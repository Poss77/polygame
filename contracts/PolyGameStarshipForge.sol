// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

interface IPolyGameStarshipNFT {
    function mintFee() external view returns (uint256);
    function treasury() external view returns (address payable);
    function ownerOf(uint256 tokenId) external view returns (address);
    function transferFrom(address from, address to, uint256 tokenId) external;
    function ownerMint(address recipient, string calldata customName) external returns (uint256);
    function ownerMintWithDNA(address recipient, uint256 customDna, string calldata customName) external returns (uint256);
    function setBaseURI(string calldata newBaseURI) external;
    function setMintFee(uint256 newFee) external;
    function setTreasury(address payable newTreasury) external;
    function setPgtTokenAddress(address newPgtToken) external;
    function setDefaultRoyalty(address receiver, uint96 feeNumerator) external;
    function setAuthorizedOperator(address operator, bool authorized) external;
    function withdrawTreasury() external;
    function transferOwnership(address newOwner) external;
}

interface IERC20Minimal {
    function transfer(address to, uint256 amount) external returns (bool);
}

interface IERC721Minimal {
    function transferFrom(address from, address to, uint256 tokenId) external;
}

/**
 * @title PolyGameStarshipForge
 * @dev Unified controller for PolyGameStarshipNFT (Polygon Mainnet):
 *  - 1-click batchMint(1..10) with optional future bundle discounts
 *  - 1-click batchBurn(tokenIds[]) to 0x0000...dEaD for Starforge Prime salvage
 *  - Instant signed-voucher claimVoucher(...) for Fusion Forge, 2x Wildcard Random Mints,
 *    and future event/contest/achievement ship drops (zero manual admin approvals!)
 *  - Full onlyOwner pass-throughs to PolyGameStarshipNFT + returnStarshipOwnership() escape hatch
 */
contract PolyGameStarshipForge is Ownable {
    struct Voucher {
        uint256 nonce;
        uint256 targetDna;
        uint256 quantity;
        uint8 reasonCode;
        uint256 deadline;
        string customName;
    }

    IPolyGameStarshipNFT public immutable starship;
    address public constant DEAD_ADDRESS = 0x000000000000000000000000000000000000dEaD;

    // EIP-2 low-s threshold to block ECDSA signature malleability
    bytes32 private constant SECP256K1_N_DIV_2 =
        0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0;

    // Low-privilege server signer used solely for signed mint vouchers (NOT Master Admin!)
    address public voucherSigner;

    // Emergency pause switch (halts player mint/burn/voucher actions)
    bool public paused = false;

    // Reentrancy guard
    bool private _locked = false;

    // Configurable batch limits
    uint256 public maxBatchMint = 10;
    uint256 public maxBatchBurn = 20;

    // Optional future bundle discount (e.g., minQty=10, discountBps=1000 => 10% off 10x mint)
    uint256 public batchDiscountMinQty = 0;
    uint256 public batchDiscountBps = 0;

    // Optional future anti-spam fee on voucher claims (default 0 POL)
    uint256 public voucherClaimFee = 0;

    // Global UTC-day safety cap for voucher-minted ships
    uint256 public maxDailyVoucherMints = 100;

    // Replay protection & daily rate tracking
    mapping(uint256 => bool) public usedNonces;
    mapping(uint256 => uint256) public dailyVoucherMints;

    // --- Events ---
    event BatchMinted(address indexed minter, uint256 count, uint256[] tokenIds, uint256 totalPaid);
    event BatchBurned(address indexed burner, uint256[] tokenIds);
    event VoucherClaimed(
        address indexed recipient,
        uint256 indexed nonce,
        uint8 indexed reasonCode,
        uint256 targetDna,
        uint256 quantity,
        uint256[] tokenIds
    );
    event VoucherSignerUpdated(address indexed oldSigner, address indexed newSigner);
    event PausedUpdated(bool paused);
    event MaxDailyVoucherMintsUpdated(uint256 newCap);
    event BatchLimitsUpdated(uint256 maxMint, uint256 maxBurn);
    event BatchDiscountUpdated(uint256 minQty, uint256 discountBps);
    event VoucherClaimFeeUpdated(uint256 newFee);
    event StarshipOwnershipTransferred(address indexed newOwner);

    modifier whenNotPaused() {
        require(!paused, "Forge paused");
        _;
    }

    modifier nonReentrant() {
        require(!_locked, "Reentrant call");
        _locked = true;
        _;
        _locked = false;
    }

    constructor(address _starshipContract, address _voucherSigner) Ownable(msg.sender) {
        require(_starshipContract != address(0), "Invalid starship addr");
        require(_voucherSigner != address(0), "Invalid signer addr");
        starship = IPolyGameStarshipNFT(_starshipContract);
        voucherSigner = _voucherSigner;
    }

    // --- VIEW HELPERS ---

    /**
     * @dev Calculates total POL cost for batchMint(count), applying any active bundle discount.
     */
    function getBatchMintCost(uint256 count) public view returns (uint256) {
        require(count >= 1 && count <= maxBatchMint, "Invalid count");
        uint256 base = starship.mintFee() * count;
        if (batchDiscountMinQty > 0 && count >= batchDiscountMinQty && batchDiscountBps > 0) {
            return (base * (10000 - batchDiscountBps)) / 10000;
        }
        return base;
    }

    /**
     * @dev Returns remaining voucher-minted ships allowed in the current UTC day.
     */
    function getRemainingDailyVoucherMints() external view returns (uint256) {
        uint256 today = block.timestamp / 1 days;
        uint256 used = dailyVoucherMints[today];
        if (used >= maxDailyVoucherMints) return 0;
        return maxDailyVoucherMints - used;
    }

    /**
     * @dev Batch-checks whether an array of voucher nonces have already been used.
     */
    function areNoncesUsed(uint256[] calldata nonces) external view returns (bool[] memory used) {
        uint256 len = nonces.length;
        used = new bool[](len);
        for (uint256 i = 0; i < len; i++) {
            used[i] = usedNonces[nonces[i]];
        }
        return used;
    }

    /**
     * @dev Computes the canonical domain-scoped message hash signed by voucherSigner.
     * Uses abi.encode (collision-safe) and struct calldata (immune to Remix Stack-too-deep).
     */
    function getVoucherHash(
        address recipient,
        Voucher calldata v
    ) public view returns (bytes32) {
        return keccak256(
            abi.encode(
                address(this),
                block.chainid,
                recipient,
                v.nonce,
                v.targetDna,
                v.quantity,
                v.reasonCode,
                keccak256(bytes(v.customName)),
                v.deadline
            )
        );
    }

    // --- CORE PLAYER ACTIONS ---

    /**
     * @dev Mints 1..maxBatchMint Starships directly to msg.sender in a single transaction.
     * Each call increments tokenId on PolyGameStarshipNFT so every ship gets unique random DNA.
     */
    function batchMint(
        uint256 count,
        string calldata customName
    ) external payable whenNotPaused nonReentrant returns (uint256[] memory tokenIds) {
        uint256 totalCost = getBatchMintCost(count);
        require(msg.value >= totalCost, "Low POL fee");

        // Forward exact cost to Starship treasury
        address payable treasury = starship.treasury();
        if (totalCost > 0) {
            (bool sent, ) = treasury.call{value: totalCost}("");
            require(sent, "Treasury transfer failed");
        }

        // Mint all ships directly to msg.sender
        tokenIds = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            tokenIds[i] = starship.ownerMint(msg.sender, customName);
        }

        // Refund any excess POL
        uint256 refund = msg.value - totalCost;
        if (refund > 0) {
            (bool refunded, ) = payable(msg.sender).call{value: refund}("");
            require(refunded, "Refund failed");
        }

        emit BatchMinted(msg.sender, count, tokenIds, totalCost);
        return tokenIds;
    }

    /**
     * @dev Permanently burns 1..maxBatchBurn owned Starships to 0x0000...dEaD in 1 click.
     * Requires prior setApprovalForAll(forgeAddress, true) on PolyGameStarshipNFT.
     */
    function batchBurn(
        uint256[] calldata tokenIds
    ) external whenNotPaused nonReentrant {
        uint256 len = tokenIds.length;
        require(len >= 1 && len <= maxBatchBurn, "Invalid burn count");

        for (uint256 i = 0; i < len; i++) {
            uint256 tokenId = tokenIds[i];
            require(starship.ownerOf(tokenId) == msg.sender, "Not ship owner");
            starship.transferFrom(msg.sender, DEAD_ADDRESS, tokenId);
        }

        emit BatchBurned(msg.sender, tokenIds);
    }

    /**
     * @dev Claims 1 guaranteed-DNA ship (v.targetDna > 0) OR 1..maxBatchMint random ships (v.targetDna == 0)
     * using a single-use server-signed voucher from voucherSigner.
     * reasonCode examples: 1=FusionTierUp, 2=Wildcard2x, 3=ContestPrize, 4=Achievement, 5=Promo
     */
    function claimVoucher(
        Voucher calldata v,
        bytes calldata signature
    ) external payable whenNotPaused nonReentrant returns (uint256[] memory tokenIds) {
        require(msg.value >= voucherClaimFee, "Low claim fee");
        require(!usedNonces[v.nonce], "Voucher already used");
        require(block.timestamp <= v.deadline, "Voucher expired");
        require(v.quantity >= 1 && v.quantity <= maxBatchMint, "Invalid quantity");

        if (v.targetDna > 0) {
            require(v.quantity == 1, "Fixed DNA qty must be 1");
            require(v.targetDna >= 100000 && v.targetDna <= 999999, "Invalid DNA");
        }

        uint256 today = block.timestamp / 1 days;
        require(dailyVoucherMints[today] + v.quantity <= maxDailyVoucherMints, "Daily voucher cap hit");

        // Verify signed voucher (domain-scoped to this contract & chainId)
        bytes32 messageHash = getVoucherHash(msg.sender, v);
        bytes32 ethSignedMessageHash = keccak256(
            abi.encodePacked("\x19Ethereum Signed Message:\n32", messageHash)
        );
        require(_recoverSigner(ethSignedMessageHash, signature) == voucherSigner, "Invalid signature");

        // Checks-Effects-Interactions: mark nonce & daily count BEFORE external mint calls
        usedNonces[v.nonce] = true;
        dailyVoucherMints[today] += v.quantity;

        // Forward optional claim fee to Starship treasury
        if (voucherClaimFee > 0) {
            (bool feeSent, ) = starship.treasury().call{value: voucherClaimFee}("");
            require(feeSent, "Fee transfer failed");
        }

        // Mint requested ship(s) directly to msg.sender
        tokenIds = new uint256[](v.quantity);
        if (v.targetDna > 0) {
            tokenIds[0] = starship.ownerMintWithDNA(msg.sender, v.targetDna, v.customName);
        } else {
            for (uint256 i = 0; i < v.quantity; i++) {
                tokenIds[i] = starship.ownerMint(msg.sender, v.customName);
            }
        }

        // Refund any excess POL
        uint256 refund = msg.value - voucherClaimFee;
        if (refund > 0) {
            (bool refunded, ) = payable(msg.sender).call{value: refund}("");
            require(refunded, "Refund failed");
        }

        emit VoucherClaimed(msg.sender, v.nonce, v.reasonCode, v.targetDna, v.quantity, tokenIds);
        return tokenIds;
    }

    function _recoverSigner(bytes32 digest, bytes calldata sig) internal pure returns (address) {
        require(sig.length == 65, "Invalid sig length");
        bytes32 r;
        bytes32 s;
        uint8 v;
        assembly {
            r := calldataload(sig.offset)
            s := calldataload(add(sig.offset, 32))
            v := byte(0, calldataload(add(sig.offset, 64)))
        }
        if (v < 27) v += 27;
        require(v == 27 || v == 28, "Invalid sig v");
        require(uint256(s) <= uint256(SECP256K1_N_DIV_2), "Invalid sig s");
        address signer = ecrecover(digest, v, r, s);
        require(signer != address(0), "Zero signer");
        return signer;
    }

    // --- MASTER ADMIN PASS-THROUGHS TO PolyGameStarshipNFT ---

    function adminOwnerMint(address recipient, string calldata customName) external onlyOwner returns (uint256) {
        return starship.ownerMint(recipient, customName);
    }

    function adminBatchOwnerMint(
        address recipient,
        uint256 count,
        string calldata customName
    ) external onlyOwner returns (uint256[] memory tokenIds) {
        require(count >= 1 && count <= maxBatchMint, "Invalid count");
        tokenIds = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            tokenIds[i] = starship.ownerMint(recipient, customName);
        }
        return tokenIds;
    }

    function adminOwnerMintWithDNA(
        address recipient,
        uint256 customDna,
        string calldata customName
    ) external onlyOwner returns (uint256) {
        return starship.ownerMintWithDNA(recipient, customDna, customName);
    }

    function adminSetBaseURI(string calldata newBaseURI) external onlyOwner {
        starship.setBaseURI(newBaseURI);
    }

    function adminSetMintFee(uint256 newFee) external onlyOwner {
        starship.setMintFee(newFee);
    }

    function adminSetTreasury(address payable newTreasury) external onlyOwner {
        starship.setTreasury(newTreasury);
    }

    function adminSetPgtTokenAddress(address newPgtToken) external onlyOwner {
        starship.setPgtTokenAddress(newPgtToken);
    }

    function adminSetDefaultRoyalty(address receiver, uint96 feeNumerator) external onlyOwner {
        starship.setDefaultRoyalty(receiver, feeNumerator);
    }

    function adminSetAuthorizedOperator(address operator, bool authorized) external onlyOwner {
        starship.setAuthorizedOperator(operator, authorized);
    }

    function adminWithdrawStarshipTreasury() external onlyOwner {
        starship.withdrawTreasury();
    }

    /**
     * @dev Emergency escape hatch: returns ownership of PolyGameStarshipNFT to Master Admin (or new Forge).
     */
    function returnStarshipOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Zero address");
        starship.transferOwnership(newOwner);
        emit StarshipOwnershipTransferred(newOwner);
    }

    /**
     * @dev Disabled to prevent accidental permanent lockout of Forge & Starship ownership.
     */
    function renounceOwnership() public virtual override onlyOwner {
        revert("Renounce disabled");
    }

    // --- FORGE CONFIGURATION & EMERGENCY RESCUE ---

    function setVoucherSigner(address newSigner) external onlyOwner {
        require(newSigner != address(0), "Zero address");
        emit VoucherSignerUpdated(voucherSigner, newSigner);
        voucherSigner = newSigner;
    }

    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
        emit PausedUpdated(_paused);
    }

    function setMaxDailyVoucherMints(uint256 newCap) external onlyOwner {
        maxDailyVoucherMints = newCap;
        emit MaxDailyVoucherMintsUpdated(newCap);
    }

    function setBatchLimits(uint256 _maxMint, uint256 _maxBurn) external onlyOwner {
        require(_maxMint >= 1 && _maxMint <= 25, "Bad maxMint");
        require(_maxBurn >= 1 && _maxBurn <= 50, "Bad maxBurn");
        maxBatchMint = _maxMint;
        maxBatchBurn = _maxBurn;
        emit BatchLimitsUpdated(_maxMint, _maxBurn);
    }

    function setBatchDiscount(uint256 minQty, uint256 discountBps) external onlyOwner {
        require(discountBps <= 5000, "Discount > 50%");
        require(discountBps == 0 || minQty >= 1, "minQty required");
        batchDiscountMinQty = discountBps == 0 ? 0 : minQty;
        batchDiscountBps = discountBps;
        emit BatchDiscountUpdated(batchDiscountMinQty, discountBps);
    }

    function setVoucherClaimFee(uint256 newFee) external onlyOwner {
        voucherClaimFee = newFee;
        emit VoucherClaimFeeUpdated(newFee);
    }

    function rescuePOL(address payable to) external onlyOwner {
        require(to != address(0), "Zero address");
        uint256 bal = address(this).balance;
        require(bal > 0, "Zero POL");
        (bool ok, ) = to.call{value: bal}("");
        require(ok, "Rescue failed");
    }

    function rescueERC20(address token, address to, uint256 amount) external onlyOwner {
        require(to != address(0), "Zero address");
        require(IERC20Minimal(token).transfer(to, amount), "ERC20 rescue failed");
    }

    function rescueERC721(address token, address to, uint256 tokenId) external onlyOwner {
        require(to != address(0), "Zero address");
        IERC721Minimal(token).transferFrom(address(this), to, tokenId);
    }
}
