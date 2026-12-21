// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract LearningPoints {
    address public immutable admin;

    struct Task {
        string title;
        uint256 reward;
        bool exists;
    }

    struct Reward {
        string name;
        uint256 cost;
        bool exists;
    }

    struct Submission {
        bytes32 proofHash;
        bool submitted;
        bool approved;
    }

    struct RedemptionRecord {
        bytes32 rewardId;
        uint256 cost;
        uint256 timestamp;
    }

    mapping(bytes32 => Task) public tasks;
    mapping(bytes32 => Reward) public rewards;
    mapping(address => mapping(bytes32 => Submission)) private _submissions;
    mapping(address => uint256) private _points;
    mapping(address => mapping(bytes32 => uint256)) private _redemptionCounts;
    mapping(address => RedemptionRecord[]) private _redemptions;

    bytes32[] private _taskIds;
    bytes32[] private _rewardIds;

    event TaskCreated(bytes32 indexed taskId, string title, uint256 reward);
    event RewardCreated(bytes32 indexed rewardId, string name, uint256 cost);
    event SubmissionRecorded(address indexed student, bytes32 indexed taskId, bytes32 proofHash);
    event SubmissionRejected(address indexed student, bytes32 indexed taskId, string reason);
    event PointsGranted(address indexed student, bytes32 indexed taskId, uint256 amount, uint256 newBalance);
    event PointsRedeemed(
        address indexed student,
        bytes32 indexed rewardId,
        uint256 cost,
        uint256 newBalance,
        uint256 redemptionCount
    );

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    function createTask(bytes32 taskId, string calldata title, uint256 reward) external onlyAdmin {
        require(taskId != bytes32(0), "Invalid task id");
        require(!tasks[taskId].exists, "Task exists");
        require(reward > 0, "Invalid reward");
        require(bytes(title).length > 0, "Empty title");

        tasks[taskId] = Task({title: title, reward: reward, exists: true});
        _taskIds.push(taskId);
        emit TaskCreated(taskId, title, reward);
    }

    function createReward(bytes32 rewardId, string calldata name, uint256 cost) external onlyAdmin {
        require(rewardId != bytes32(0), "Invalid reward id");
        require(!rewards[rewardId].exists, "Reward exists");
        require(cost > 0, "Invalid cost");
        require(bytes(name).length > 0, "Empty name");

        rewards[rewardId] = Reward({name: name, cost: cost, exists: true});
        _rewardIds.push(rewardId);
        emit RewardCreated(rewardId, name, cost);
    }

    function submitCompletion(bytes32 taskId, bytes32 proofHash) external {
        require(tasks[taskId].exists, "Task not found");
        require(proofHash != bytes32(0), "Invalid proof");

        Submission storage submission = _submissions[msg.sender][taskId];
        require(!submission.approved, "Already completed");
        require(!submission.submitted, "Already submitted");

        submission.proofHash = proofHash;
        submission.submitted = true;
        emit SubmissionRecorded(msg.sender, taskId, proofHash);
    }

    function rejectSubmission(address student, bytes32 taskId, string calldata reason) external onlyAdmin {
        require(student != address(0), "Zero student");
        require(tasks[taskId].exists, "Task not found");

        Submission storage submission = _submissions[student][taskId];
        require(submission.submitted && !submission.approved, "No pending submission");

        submission.proofHash = bytes32(0);
        submission.submitted = false;
        emit SubmissionRejected(student, taskId, reason);
    }

    function grantPoints(address student, bytes32 taskId) external onlyAdmin {
        require(student != address(0), "Zero student");
        Task storage task = tasks[taskId];
        require(task.exists, "Task not found");

        Submission storage submission = _submissions[student][taskId];
        require(submission.submitted, "No pending submission");
        require(!submission.approved, "Already completed");

        submission.approved = true;
        _points[student] += task.reward;
        emit PointsGranted(student, taskId, task.reward, _points[student]);
    }

    function redeemPoints(bytes32 rewardId) external {
        Reward storage reward = rewards[rewardId];
        require(reward.exists, "Reward not found");

        uint256 cost = reward.cost;
        uint256 balance = _points[msg.sender];
        require(balance >= cost, "Insufficient points");

        uint256 newBalance = balance - cost;
        _points[msg.sender] = newBalance;

        uint256 count = _redemptionCounts[msg.sender][rewardId] + 1;
        _redemptionCounts[msg.sender][rewardId] = count;
        _redemptions[msg.sender].push(
            RedemptionRecord({rewardId: rewardId, cost: cost, timestamp: block.timestamp})
        );

        emit PointsRedeemed(msg.sender, rewardId, cost, newBalance, count);
    }

    function getBalance(address student) external view returns (uint256) {
        return _points[student];
    }

    function hasCompleted(address student, bytes32 taskId) external view returns (bool) {
        return _submissions[student][taskId].approved;
    }

    function getSubmission(address student, bytes32 taskId) external view returns (Submission memory) {
        return _submissions[student][taskId];
    }

    function getRedemptionCount(address student, bytes32 rewardId) external view returns (uint256) {
        return _redemptionCounts[student][rewardId];
    }

    function getRedemptions(address student) external view returns (RedemptionRecord[] memory) {
        return _redemptions[student];
    }

    function getTaskIds() external view returns (bytes32[] memory) {
        return _taskIds;
    }

    function getRewardIds() external view returns (bytes32[] memory) {
        return _rewardIds;
    }

    function taskCount() external view returns (uint256) {
        return _taskIds.length;
    }

    function rewardCount() external view returns (uint256) {
        return _rewardIds.length;
    }
}
