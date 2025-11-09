// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract DigitalFIR {
    struct FIR {
        uint id;
        string complainant;
        string details;
        // Optional evidence stored on-chain; beware of size. Keep reasonably small (e.g., <=128KB)
        bytes evidence;
        string contentType; // e.g., image/png
        uint256 timestamp;
        address filedBy;
    }

    mapping(uint => FIR) public firRecords;
    uint public firCount;

    event FIRFiled(uint indexed id, string complainant, string details, address filedBy, uint256 timestamp, bytes32 evidenceHash);

    function fileFIR(string memory _complainant, string memory _details) public {
        firCount++;
        firRecords[firCount] = FIR({
            id: firCount,
            complainant: _complainant,
            details: _details,
            evidence: "",
            contentType: "",
            timestamp: block.timestamp,
            filedBy: msg.sender
        });
        emit FIRFiled(firCount, _complainant, _details, msg.sender, block.timestamp, bytes32(0));
    }

    function getFIR(uint _id) public view returns (FIR memory) {
        require(_id > 0 && _id <= firCount, "Invalid FIR ID");
        return firRecords[_id];
    }

    // New function to file FIR with on-chain evidence image (size-capped for practicality)
    function fileFIRWithEvidence(
        string calldata _complainant,
        string calldata _details,
        bytes calldata _evidence,
        string calldata _contentType
    ) external {
        require(_evidence.length <= 131072, "Evidence too large"); // ~128KB cap
        firCount++;
        firRecords[firCount] = FIR({
            id: firCount,
            complainant: _complainant,
            details: _details,
            evidence: _evidence,
            contentType: _contentType,
            timestamp: block.timestamp,
            filedBy: msg.sender
        });
        emit FIRFiled(firCount, _complainant, _details, msg.sender, block.timestamp, keccak256(_evidence));
    }
}
