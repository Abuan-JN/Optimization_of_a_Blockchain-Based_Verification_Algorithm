# Optimization_of_a_Blockchain-Based_Verification_Algorithm
A Thesis Presented to the faculty of the College of Information Technology and Computer Studies Pamantasan ng Lungsod ng Muntinlupa Muntinlupa City

--------

# CHAPTER 1: INTRODUCTION

## BACKGROUND OF THE STUDY

Academic credentials such as diplomas, transcripts, and certificates are essential documents used for employment, professional licensure, and further studies. In many institutions, these records are still managed through centralized databases and verified through manual or semi-manual processes. While practical, these approaches are vulnerable to tampering, unauthorized access, document forgery, and delays in verification, which can weaken institutional credibility and reduce trust among employers and other verifiers.

Blockchain technology offers a promising direction for solving these problems because of its decentralized, immutable, and transparent characteristics. For academic credentials, blockchain can store cryptographic hashes and verification data that allow records to be validated without exposing the full original document. This makes it possible to detect tampering and support secure verification while preserving record integrity.

However, many existing studies focus on blockchain as a system solution rather than as an algorithmic problem. For a Computer Science–focused thesis, the important question is not only whether blockchain can store academic records, but also how the verification algorithm behaves in terms of correctness, computational cost, and efficiency. This study addresses that gap by optimizing a blockchain-based verification algorithm for tamper-resistant academic credentials, with emphasis on verification time, hash computation, signature validation, and overall algorithmic performance.

## STATEMENT OF THE PROBLEM

This study aims to optimize a blockchain-based verification algorithm for secure and tamper-resistant academic credential authentication. Specifically, it seeks to answer the following questions:

- What is the verification time of the proposed blockchain-based algorithm when processing academic credentials?
- How accurate is the proposed algorithm in accepting valid credentials and rejecting tampered ones?
- What is the computational overhead of the proposed algorithm in terms of hashing, signature validation, and blockchain transaction processing?
- How does the optimized algorithm compare with a traditional verification approach in terms of security and efficiency?
- What improvements can be made to the algorithm to reduce processing delay without compromising correctness and tamper resistance?

## OBJECTIVE OF THE STUDY

**General Objective**

To design, optimize, and evaluate a blockchain-based verification algorithm for secure, tamper-resistant, and efficient validation of academic credentials using cryptographic hashing and digital signatures.

## Specific Objectives

- To analyze vulnerabilities in existing academic credential verification processes.
- To design a blockchain-based verification algorithm for tamper-resistant credential storage and validation.
- To integrate cryptographic hashing and digital signature mechanisms within the verification algorithm.
- To implement a prototype solely as a platform for executing and testing the verification algorithm.
- To evaluate the algorithm’s performance in terms of security, reliability, and verification efficiency compared to a traditional approach.

## SIGNIFICANCE OF THE STUDY

This study is significant for the following reasons:

- For the Computer Science field

This study contributes an algorithm-focused framework for blockchain-based credential verification, with emphasis on verification time, tamper detection, correctness, and computational overhead. It helps establish how blockchain properties affect algorithmic performance in academic authentication.

- For academic institutions

The study provides a benchmarking approach for comparing centralized verification and blockchain-based verification. This may help institutions understand whether an optimized algorithm can reduce verification cost, processing delay, and reliance on manual checking.

- For the university’s record management processes

The proposed algorithm may improve the efficiency of academic credential verification by reducing redundant computations and minimizing delays in checking record validity. This can support more sustainable and secure verification practices.

- For students and graduates

A tamper-resistant verification algorithm can help protect credentials from alteration and fraud, making their academic records easier to authenticate when applying for work or further study.

- For employers and external verifiers

The study may provide a faster and more reliable way to confirm the authenticity of academic credentials, reducing the risk of accepting forged or modified documents.

- For future researchers

The study may serve as a reference for further work on blockchain optimization, verification performance, cryptographic cost, and secure academic record authentication.

## SCOPE AND LIMITATIONS

**Scope**

This study focuses on the following:

- **Algorithm design and optimization: **The study designs and optimizes a blockchain-based verification algorithm for academic credentials.
- **Cryptographic mechanisms: **The algorithm uses cryptographic hashing and digital signatures to ensure integrity and authenticity.
- **Blockchain-based verification process: **The study evaluates how the blockchain structure supports tamper-resistant record validation.
- **Performance measurement: **The study measures verification time, correctness, tamper detection, and computational overhead.
- **Prototype testing: **The study uses a prototype only as an experimental platform for testing the proposed verification algorithm.
- **Comparison with a traditional approach: **The proposed algorithm will be compared against a centralized or non-optimized verification method as baseline.
- **Blockchain environment: **The study will be implemented in a permissioned blockchain setup such as Hyperledger Fabric, with a defined consensus or endorsement mechanism suitable for controlled testing.

**Limitations**

The study is limited by the following:

- **Limited dataset: **The algorithm will be tested using only a limited number of synthetic or anonymized academic records.
- **Controlled environment: **The evaluation will be conducted in a test environment, so results may differ from actual large-scale institutional deployment.
- **Data-entry assumption:** The study assumes that the data entered by the registrar or authorized issuer is truthful and correct at the point of entry. The blockchain can preserve integrity after entry, but it cannot verify the truthfulness of the original input.
- **Prototype-only implementation: **The prototype is intended for testing the algorithm only and is not a full production-ready system.
- **Excluded concerns: **The study does not fully address policy, legal, organizational, or long-term operational issues in live institutional settings.

# CHAPTER 2: REVIEW OF THE RELATED LITERATURE AND STUDIES

## FOUNDATION OF THE STUDY

This study is founded on the application of blockchain technology and cryptographic algorithms to academic credential management and verification. Blockchain is a decentralized, distributed ledger that records transactions in an immutable and verifiable manner. Its core properties, immutability, transparency, and decentralization make it suitable for use cases where data integrity and tamper-resistance are critical, such as academic records.

In academic credentialing, blockchain can store cryptographic hashes of records (rather than full sensitive data), enabling third parties to verify authenticity by comparing hashes without directly accessing raw data. Cryptographic hash functions produce fixed-length digests that change completely if the input changes even slightly, making them effective for tamper detection. Digital signatures add an additional layer by binding a credential to the issuing institution’s private key, allowing verifiers to confirm authenticity using the corresponding public key.

Various studies have proposed blockchain-based frameworks for academic certificate storage and verification, demonstrating that such systems can reduce fraud, enhance transparency, and speed up verification processes compared to traditional methods. These works provide the conceptual and technical basis upon which this study builds an optimized verification algorithm for academic credentials.

## RELATED LITERATURE

Khan et al. proposed a blockchain-based academic credential verification system that stores cryptographic hashes of certificates on a blockchain ledger and uses quick response (QR) codes for verification. Their work demonstrates how immutability and transparency can be leveraged to detect falsified credentials and streamline verification. Pérez et al. presented a blockchain system that ensures academic integrity by using distributed consensus to validate degree information, highlighting how blockchains can prevent unauthorized alterations and support reliable verification processes.

Chen et al. introduced a zero-knowledge proof–enabled blockchain-based academic record verification system, which focuses on preserving privacy while still allowing verifiers to confirm the validity of credentials. This approach integrates advanced cryptographic techniques with blockchain to protect sensitive information, an important consideration for compliance with data privacy regulations. Similarly, other authors have proposed frameworks for blockchain-based academic certificate authentication and have outlined conceptual models that integrate hashing, digital signatures, and smart contracts to improve the trustworthiness and automation of verification.

These studies emphasize that the combined use of blockchain, cryptographic hashing, and digital signatures provides a strong foundation for secure and tamper-resistant academic record management. However, many of them concentrate on system-level design or proof-of-concept implementations rather than detailed algorithmic analysis of the verification process.

## RELATED STUDIES

Several implementation-oriented studies provide additional context. Khan et al. reported performance gains when using a blockchain-based system to issue and verify credentials by comparing verification speed and fraud detection rates to traditional manual processes. Pérez et al. evaluated a degree verification prototype using blockchain consensus mechanisms, demonstrating that records stored on the blockchain remained unchanged and verifiable even if local copies were tampered with.

Chen et al. tested a system that integrates zero-knowledge proofs into the verification workflow, enabling verifiers to confirm academic data without directly accessing sensitive information. While this enhances privacy, it introduces computational overhead. Other studies have implemented blockchain frameworks for academic certificates, describing system architectures and prototypes that use hashing and digital signatures to secure records and smart contracts to automate verification requests.

Collectively, these studies indicate that blockchain-based verification systems can provide improved security and transparency. However, they also highlight performance and scalability challenges and often provide limited discussion of algorithm-level optimization.

## SYNTHESIS

The reviewed literature and studies consistently suggest that blockchain technology, when combined with cryptographic hashing and digital signatures, provides a strong foundation for tamper-resistant and automated academic credential verification. Existing systems demonstrate that storing hashed representations of credentials on a blockchain can reduce document forgery and improve verification compared to traditional manual or centralized approaches.

Nevertheless, several algorithmic aspects of the verification process remain underexplored. Many studies focus primarily on overall system architecture and security features rather than the computational performance of the verification algorithm. In particular, limited attention has been given to *verification time complexity, hash computation overhead, digital signature validation cost, and the scalability of the verification process* as the number of credentials increases. Furthermore, few studies provide a quantitative comparison between optimized blockchain-based verification and traditional verification methods in terms of processing time and computational efficiency.

This study addresses these gaps by focusing on the optimization of a blockchain-based algorithm for academic credential verification. It integrates cryptographic hashing and digital signatures within a blockchain framework and evaluates the algorithm in terms of security, reliability, verification time, computational overhead, and overall efficiency. By analyzing these algorithmic factors alongside user perceptions and system-generated performance data, the study aims to provide a more comprehensive assessment of the effectiveness and optimization of blockchain-based academic credential verification. .

## CONCEPTUAL FRAMEWORK

The conceptual framework of this study is based on the transformation of the traditional academic record verification process into a blockchain-enabled, algorithm-driven system.

- Input:
- Student academic records (e.g., grades, diplomas, transcripts) from an existing academic record management system.
- Process:
- Identification and analysis of vulnerabilities in the current system.
- Design of a blockchain-based verification algorithm that:
- Applies cryptographic hashing to academic records.
- Uses digital signatures to verify the issuer of credentials.
- Records hashed credentials on a blockchain ledger.
- Implementation of a smart contract to automate verification process and responses.
- Output:
- A prototype system that provides secure, tamper resistant, and efficient verification of the student academic credentials.
- Evaluation results comparing the proposed algorithm with the traditional verification method in terms of security, reliability, and verification efficiency.

In this framework, the independent variables include the use of blockchain, cryptographic hashing, and digital signatures in the verification algorithm, while the dependent variables include the level of security, reliability, efficiency, and user acceptance achieved by the system.

*Figure no. 01: Conceptual Framework*

## DEFINITION OF TERMS

For the purpose of this study, the following terms are defined:

- **Academic Credentials** – Official documents such as diplomas, transcripts, and certificates that represent a student’s academic achievements.
- **Blockchain **– A decentralized, distributed ledger technology used to record transactions in an immutable and verifiable manner, providing tamper-resistant data storage.
- **Verification Algorithm** – A step-by-step computational procedure that defines how academic credentials are validated using blockchain and cryptographic techniques.
- **Cryptographic Hashing** – The process of converting input data into a fixed-length hash value using a hash function (e.g., SHA-256), where any change in the input produces a different hash.
- **Digital Signature** – A cryptographic mechanism using a private–public key pair to sign and verify data, ensuring authenticity and integrity of the signed information.
- **Tamper-Resistant** – A property of a system that makes it difficult or infeasible for an attacker to alter stored data without detection.
- **Smart Contract** – Self-executing code stored on a blockchain that automatically enforces predefined rules and conditions when triggered.
- **Verification Efficiency** – The performance of the verification process in terms of response time, resource usage, and throughput, compared to traditional methods.

# CHAPTER 3: RESEARCH METHODOLOGY

## MATERIALS

**Hardware and Implementation Environment**

The study will use desktop computers or laptops as the primary development, deployment, and performance-testing environment for the blockchain-based academic credential verification system. The hardware specifications, including processor, RAM, and storage capacity, will be documented because these factors can directly influence chaincode execution time, cryptographic computation, transaction processing, and overall system response time.

A local network and internet connection will be used to establish communication among the blockchain network components and the supporting web application. Network conditions such as latency, bandwidth, and transaction traffic will be considered during performance evaluation because they may affect transaction submission, endorsement, validation, and verification time.

Mobile devices such as smartphones and tablets may also be used to test credential verification through the web interface. These devices will primarily be used to evaluate accessibility and user-side response rather than the core blockchain algorithm performance.

** Software and Blockchain Implementation Environment**

Hyperledger Fabric will be used as the blockchain platform for implementing the academic credential verification system. The Fabric network will be configured under controlled conditions to evaluate algorithm performance. Particular attention will be given to the endorsement policy, chaincode execution, transaction processing, block configuration, and number of participating peers, as these parameters can directly influence verification time and system throughput.

JavaScript will be used as the primary programming language for the chaincode and backend components of the system. It will also be used for transaction generation, system integration, and performance-testing scripts. Using one primary programming language will provide a consistent implementation environment for measuring algorithm performance.

MongoDB will be used as the database for storing supporting academic credential information that does not need to be stored directly on the blockchain. It will also provide the conventional database component required by the system for retrieving credential-related information.

Cryptographic hashing and digital signatures will be incorporated into the credential verification process. The study will measure the computational overhead associated with hash generation, hash comparison, and signature validation because these operations directly contribute to credential verification time.

HTML, CSS, and JavaScript will be used to develop the web-based user interface for students, registrar personnel, and employers. The interface will provide functions for submitting, retrieving, and verifying academic credentials while keeping the measurement of core blockchain algorithm performance separate from user-interface performance.

Visual Studio Code will be used as the primary integrated development environment for coding, debugging, chaincode development, and system configuration.

Microsoft Excel will be used to organize and analyze the collected performance measurements. It will be used to calculate descriptive statistics and compare the results of different experimental configurations.

** Data**

The study will use sample academic credential data as the primary dataset for testing the blockchain-based verification system. The dataset will consist of simulated or authorized academic records such as student identification number, student name or anonymized identifier, degree or program, institution, graduation year, credential type, and other necessary credential metadata. Real student records will not be required for the experimental evaluation to avoid exposing sensitive personal information.

Each sample credential will be processed to generate a cryptographic hash, which will serve as the unique digital representation of the credential information stored or referenced by the blockchain system. The corresponding hash values will be used during verification to determine whether the submitted credential matches the original registered credential.

The dataset will also include digital signatures and verification records when applicable. These data will be used to evaluate the time and computational cost associated with signature generation and validation during the credential verification process.

In addition to credential data, the study will collect transaction and performance data generated during the experiments. These will include transaction submission time, endorsement time, validation time, chaincode execution time, hash computation time, signature validation time, total verification time, transaction throughput, and resource utilization. These measurements will serve as the basis for evaluating the performance of the implemented verification algorithm.

Different dataset and transaction workloads may be prepared to determine how the system performs under varying conditions. The same dataset structure and testing procedures will be maintained across experiments to ensure that the comparison of results is consistent and reproducible.

Performance Evaluation Conditions

To ensure that the optimization results are measurable and reproducible, the study will maintain consistent hardware, software, and dataset configurations during testing. Different experimental conditions may be applied by varying the endorsement policy, transaction workload, number of peers, block configuration, and network conditions.

The collected performance data will be compared across the different configurations. The evaluation will focus on verification time, transaction processing time, throughput, hash computation overhead, signature validation time, chaincode execution time, and resource utilization to determine which implementation configuration provides more efficient academic credential verification.

## RESEARCH DESIGN

This study adopts a **computational modeling and experimental evaluation research design**.

 The primary focus is on the blockchain-based verification algorithm, its security properties, and its performance characteristics, rather than on full system deployment or user acceptance.

The verification algorithm is first modeled using cryptographic hashing, digital signatures, and blockchain ledger operations.

 This model is then implemented and executed on a Hyperledger Fabric-based experimental platform, which serves solely as a testbed for running and measuring the algorithm.

Experimental evaluation involves executing the algorithm over sets of valid and tampered academic credentials, measuring verification time, correctness, and tamper detection, and comparing these results with a traditional centralized or non-optimized verification approach.

 User surveys and interviews are collected only as supporting, contextual data, and are not treated as primary evidence of algorithmic optimization.

## RESEARCH QUESTIONS

This study aims to answer the following questions:

- What is the verification accuracy and tamper detection rate of the proposed blockchain-based verification algorithm when validating academic credentials under controlled test conditions?
- What is the verification time and computational overhead of the proposed algorithm compared to a traditional centralized or non-optimized verification approach?
- How does the use of cryptographic hashing and digital signatures within the verification algorithm affect security (integrity, authenticity) and processing cost?
- How does the performance of the optimized verification algorithm (in terms of verification time, correctness, and tamper detection) change under different loads or numbers of credentials?
- What are the observed strengths and limitations of the algorithm based on quantitative performance metrics, and how do these compare with findings from existing blockchain-based credential verification studies?
- What supportive insights do users and domain experts provide regarding the practicality and applicability of the algorithm in real academic environments?

## POPULATION

The population of this study includes stakeholders involved in academic record issuance and verification:

- **Students**: potential users who will access and request verification of their academic credentials.
- **School Administrators**: decision maker responsible for adopting and overseeing the credential management system.
- **Registrar Staff**: personnel directly involved in issuing, managing, and verifying student records.
- **IT Experts/Developers**: individuals who will evaluate the technical performance, security, and feasibility of the system.

A sample will drawn from a specific school or university, consisting approximately of:

- 30 - 50 Students
- 5 - 10 School staff (registrar and administrative personnel)
- 3 - 5 IT experts

## METHODS OF COLLECTING DATA

The researchers will use **system testing** as the primary method of data collection and evaluation, while surveys, interviews, and observation will serve as supplementary methods. The collected data will be used to evaluate the security, authenticity, integrity, tamper resistance, efficiency, and usability of the proposed blockchain-based academic credential verification system.

## System Testing

The developed blockchain-based system will undergo systematic testing by the researchers to determine its effectiveness and performance. The results of system testing will serve as the primary basis for answering the research questions and evaluating the proposed system.

The following measures will be assessed:

- **Security and Tamper Resistance** – Controlled alterations will be introduced to sample academic records to determine whether unauthorized changes can be detected by the blockchain-based system.
- **Verification Accuracy** – The ability of the system to correctly identify authentic and tampered academic credentials.
- **Authenticity and Integrity** – The ability of the system to maintain and verify the authenticity and integrity of stored academic records.
- **Verification Time** – The time required to verify academic credentials using the proposed system compared with the traditional verification method.
- **Verification Success Rate** – The percentage of successful and failed verification attempts.

The results will provide objective and measurable evidence of the proposed system’s security, tamper resistance, accuracy, authenticity, integrity, and efficiency.

**Survey Questionnaire**

A structured questionnaire will be administered to selected students and school staff who will interact with or evaluate the proposed system. The survey will provide supplementary information regarding users’ perceptions of the system.

The questionnaire will measure:

- Perceived security and protection of academic records.
- Perceived authenticity and integrity of academic credentials.
- Perceived efficiency and ease of the verification process.
- Usability, usefulness, satisfaction, and acceptance of the system.

Responses will be measured using a 5-point Likert scale. The survey results will support the findings from system testing but will not serve as the primary basis for determining system effectiveness.

**Interviews**

Semi-structured interviews will be conducted with selected school administrators and IT professionals to obtain supplementary qualitative information.

The interviews will focus on:

- Security and reliability concerns in academic record verification.
- Problems and limitations encountered in the traditional verification process.
- Challenges related to system implementation and integration.
- Institutional readiness and policy considerations.

The interview findings will provide contextual information that can help explain and support the quantitative results obtained from system testing.

**Observation**

The researchers will observe selected participants while they use the proposed system during the testing process. Observations will focus on:

- Difficulties encountered during credential verification.
- User errors and navigation problems.
- System errors, delays, or processing bottlenecks.
- User interaction with the proposed system.

The observations will supplement the system testing and survey results by providing additional information about the system’s usability and actual operation.

In this study, system testing and experimental execution of the verification algorithm constitute the primary evaluation method. Surveys, interviews, and observations are used only as supplementary tools to provide context and interpretability for the quantitative performance results, and do not serve as the main basis for conclusions about algorithm optimization and effectiveness.

## DATA ANALYSIS

The data obtained from the study will be examined through both quantitative and qualitative approaches. Objective results from system testing will serve as the main basis for assessing the performance, security, accuracy, and efficiency of the proposed blockchain-enabled academic record verification system. Data gathered through surveys, interviews, and observations will only provide supporting information.

- **Quantitative Analysis**

The main quantitative analysis will focus on the measurable results produced during system testing. The following indicators will be evaluated:

- Verification Accuracy – Calculated by determining how correctly the system identifies academic records as valid or tampered based on the actual condition of each record.
- Tamper Detection Rate – Determined by testing intentionally modified records and calculating the percentage of unauthorized alterations successfully identified by the system.
- Verification Success Rate – Calculated by comparing the number of successfully completed verification attempts with the total number of verification attempts.
- Verification Time – Recorded in seconds for both the proposed blockchain-based system and the traditional verification process. The average verification time will be used to assess their relative efficiency.
- System Performance Comparison – The two verification methods will be compared based on their verification time, accuracy, success rate, and ability to detect altered records.

 Survey responses will be summarized using frequency, percentage, and weighted mean to determine users’ perceptions of usability, perceived security, efficiency, reliability, and acceptance. These responses will be treated as supporting information and will not be used as measures of technical accuracy or tamper resistance.

When appropriate, a t-test may be used to determine whether a significant difference exists between the verification times of the blockchain-based and traditional systems. The statistical procedure will be selected based on the characteristics of the collected data.

- **Qualitative Analysis**

Information obtained from the interviews will be examined using thematic analysis to identify recurring ideas concerning security issues, implementation difficulties, system reliability, institutional preparedness, and possible improvements.

The researchers will also review observation records to identify difficulties in system navigation, user errors, technical problems, and processing delays experienced during testing. These observations will be used to provide additional context for the quantitative findings.

- **Basis for Evaluating the System**

The overall performance of the proposed system will be assessed primarily through objective system testing results, including verification accuracy, tamper detection rate, verification success rate, and verification time.

Survey, interview, and observation findings will only supplement the technical results by providing information about user experiences and practical considerations. Consequently, conclusions regarding the system’s and algorithm’s effectiveness, security, tamper resistance, and efficiency will rely mainly on measurable system performance rather than user perception scores.

## CONTEXT DIAGRAM

The context diagram presents the overall interaction between external users and the Blockchain-Enabled Academic Record Verification System.

- External Entities:
- Administrator – enters and manages academic records.
- Students – views and requests access to their academic credentials.
- Verifier (Employer or Institution) – submits credential verification requests.
- Blockchain Network – stores and validates academic record hashes.
- Data Flows:
- The Administrator provides academic record data to the system, which then hashes and stores them on the blockchain.
- Students request or access their credentials via the system interface.
- Verifiers send verification requests (using credential IDs or QR codes); the system retrieves the corresponding hash from the blockchain and returns verification results (valid, invalid, or tampered).
- The Blockchain Network receives transactions from the system and returns confirmation of stored hashes.

This diagram defines system boundaries and clarifies the relationship between users and the blockchain-based verification system.

*Figure no. 02: Context Diagram*

## ALGORITHMIC STRUCTURE

The algorithmic structure describes the logical sequence of operations used in the blockchain-based academic credential verification process.

- Record Input and Validation
- Student academic records are input by the administrator.
- The system validates the data to ensure accuracy and completeness.
- Hashing and Signature Generation
- A cryptographic hash (e.g., SHA-256) of the academic record is generated.
- A digital signature is applied by the issuing institution to authenticate the record and ensure ownership.
- Blockchain Storage
- The hashed and signed record is encapsulated in a transaction and submitted to the blockchain network.
- The blockchain stores the hash in its ledger once the transaction is validated and confirmed.
- Verification Request Processing
- When a verifier submits a credential verification request, the system retrieves the stored hash from the blockchain.
- The system generates a new hash from the submitted academic record and compares it with the stored hash.
- If the hashes match and the signature is valid, the credential is considered authentic; otherwise, it is marked invalid or tampered.

This structured algorithm ensures data integrity, security, and automated verification of academic credentials.

## ALGORITHM FLOWCHART

The algorithm flowchart visually represents the step-by-step process of the blockchain-enabled academic record verification system

.*Figure** no. 03: Algorithm Flowchart*

Main steps to show in the flowchart:

- Start
- Input academic record (administrator)
- Validate record data
- Generate hash of record
- Sign hash with institution’s private key
- Store hash and signature on blockchain
- Wait for verification request
- Receive verification request (record/ID)
- Retrieve stored hash from blockchain
- Generate hash of submitted record
- Compare stored hash and generated hash
- If not equal → Output “Invalid/Tampered” → End
- If equal → Verify digital signature
- If signature valid → Output “Verified”
- Else → Output “Invalid Signature”
- End

This flowchart helps in understanding the logical flow of the system and will be drawn as a diagram in the final manuscript.

## MATHEMATICAL MODEL

The mathematical model explains the blockchain verification process using cryptographic functions and logical equations to ensure data integrity and tamper resistance.

- **Hashing of Academic Records**

Let ( R ) be the academic record data and *H*(⋅) be a cryptographic hash function (e.g., SHA-256).

*H*(*R*)=SHA-256(*R*)

- **Blockchain Ledger Representation**
  The blockchain ledger contains a sequence of hash values:

  B={H1,H2,H3,…,Hn}

 where ( B ) is the ledger and  Hi  is the hash of an academic record stored in the blockchain.

- **Verification Function**

 Let R1 be the original academic record and R2 be the record presented for verification. The verification condition is:

V=H(R1)=H(R2)

If H(R1)=H(R2)⇒Credential is valid

H(R1) !=H(R2)⇒Credential is tampered or invalid

This mathematical representation formalizes how the system determines the validity of academic credentials using cryptographic hash comparisons.

## EVALUATION

The proposed blockchain-enabled academic record verification system will be evaluated based on key performance indicators to determine its effectiveness and usability.

- **Security **– The system’s ability to protect academic records from unauthorized modification and detect tampered credentials.
- **Reliability **– The stability and consistency of system operation during multiple verification requests.
- **Efficiency **– Verification speed and response time compared to traditional methods.
- **Usability **– Ease of use for administrators, students, and verifiers.
- **Accuracy **– Correctness of verification results (valid vs. invalid/tampered classifications).

A 5-point Likert scale will be used to evaluate user perceptions of system performance:

1 – Poor
2 – Fair
3 – Good
4 – Very Good
5 – Excellent

The weighted mean will be computed to determine the overall performance and acceptability of the system. System performance metrics (e.g., average verification time, detection rate of tampered records) will be compared with those of the existing traditional verification approach to assess improvement in security, transparency, and efficiency.

## REFERENCES

S. Noshi and Y. Xu, “Development of Blockchain-Based Academic Credential Verification System,” *Open Access Library Journal*, vol. 11, no. 9, 2024, Art. e12130, doi: 10.4236/oalib.1212130. [Online]. Available: https://www.scirp.org/journal/paperinformation?paperid=136384

J. M. Pérez et al., “Blockchain ensuring academic integrity with a degree verification system,” *Scientific Reports*, vol. 15, no. 1, Mar. 2025, Art. 93913, doi: 10.1038/s41598-025-93913-6. [Online]. Available: https://www.nature.com/articles/s41598-025-93913-6

J. A. B. Moya, J. Ayoade, and M. A. Uddin, “A Zero-Knowledge Proof-Enabled Blockchain-Based Academic Record Verification System (ZKBAR-V),” *Sensors*, vol. 25, no. 11, p. 3450, May 2025, doi: 10.3390/s25113450. [Online]. Available: https://doi.org/10.3390/s25113450

S. H. Said and A. S. Dida, “A Comprehensive Blockchain-Based System for Educational Certificates Issuance and Verification,” in *Proc. IEEE*, 2025, pp. 1–6. [Online]. Available: https://ieeexplore.ieee.org/document/10890967

A. Barik, “A Faster, Integrated, and Trusted Certificate Authentication and Issuer Validation System Based on Blockchain,” *IEEE Access*, vol. 13, 2025. [Online]. Available: https://ieeexplore.ieee.org/document/10872957

A. M. San, N. Chotikakamthorn, and C. Sathitwiriyawong, “Blockchain-Based Learning Credential Verification System with Recipient Privacy Control,” in *2019 IEEE Int. Conf. Engineering, Technology and Education (TALE)*, 2019, pp. 1–5. [Online]. Available: https://ieeexplore.ieee.org/document/9225878

K. Ramya, “Academic Credential Verification System Using Blockchain,” *Int. J. Innovative Sci. Res. Technol.*, vol. 9, no. 11, pp. 1–6, Nov. 2024. [Online]. Available: https://ijisrt.com/academic-credential-verification-system-using-blockchain

Y. Liu et al., “Blockchain Based Academic Credential Verification System,” *Harbin Engineering Journal*, vol. 15, no. 2, 2024. [Online]. Available: https://harbinengineeringjournal.com/index.php/journal/article/view/4321

S. K. Singh et al., “Verifi-Chain: A Credentials Verifier Using Blockchain and IPFS,” *arXiv** preprint* arXiv:2307.05797, Jul. 2023. [Online]. Available: https://arxiv.org/abs/2307.05797

F. Casino, T. K. Dasaklis, and C. Patsakis, “A systematic literature review of blockchain-based applications,” *Telematics and Informatics*, vol. 36, pp. 55–81, Mar. 2019, doi: 10.1016/j.tele.2018.11.006.

Z. Zheng, S. Xie, H. Dai, X. Chen, and H. Wang, “An Overview of Blockchain Technology: Architecture, Consensus, and Future Trends,” in *Proc. IEEE Int. Congress on Big Data*, 2017, pp. 557–564.

G. Zyskind, O. Nathan, and A. Pentland, “Decentralizing Privacy: Using Blockchain to Protect Personal Data,” in *Proc. IEEE Security and Privacy Workshops (SPW)*, 2015, pp. 180–184, doi: 10.1109/SPW.2015.27.

S. Nakamoto, “Bitcoin: A Peer-to-Peer Electronic Cash System,” 2008. [Online]. Available: https://bitcoin.org/bitcoin.pdf

Hyperledger Foundation, “Hyperledger Blockchain Technology,” 2023. [Online]. Available: https://www.hyperledger.org

Ethereum Foundation, “Ethereum Blockchain Platform,” 2023. [Online]. Available: https://ethereum.org

S. H. Said et al., “A Blockchain Framework for Academic Certificates Authentication,” *Int. J. Advanced Computer Science and Applications*, vol. 15, no. 7, pp. 1–10, Jul. 2024. [Online]. Available: https://thesai.org/Downloads/Volume15No7/Paper_29-A_Blockchain_Framework_for_Academic_Certificates.pdf

“Academic Credential Verification System Using Blockchain,” *Int. J. Innovative Sci. Res. Technol.*, 2025. [Online]. Available: https://www.scribd.com/document/800020940/Academic-Credential-Verification-System-Using-Blockchain

“BlockCertify: A Blockchain-Based Certificate Generation and Verification System,” *Int. J. Multidisciplinary Research*, 2025. [Online]. Available: https://www.ijmrset.com/upload/29_BlockCertify%20A%20Blockchain%20Based%20Certificate%20Generation%20and%20Verification%20System

J. A. B. Moya et al., “Privacy-Enabled Academic Certificate Authentication and Verification,” *J. Parallel Distributed Computing*, vol. 196, 2025, Art. 105119. [Online]. Available: https://dl.acm.org/doi/abs/10.1016/j.jpdc.2025.105119

“How to Write the Methods Section of a Research Manuscript,” *J. Res. Med. Sci.*, 2020. [Online]. Available: https://pmc.ncbi.nlm.nih.gov/articles/PMC10676260/

“Academic Credential Verification System Using Blockchain,” *Int. J. Innovative Sci. Res. Technol.*, 2024. [Online]. Available: https://ijisrt.com/academic-credential-verification-system-using-blockchain

“Methods for Blockchain-Based Academic Credential Verification,” *Int. J. Computer Applications*, vol. 192, no. 1, pp. 20–28, Jan. 2026. [Online]. Available: https://rspublication.com/ijca/2026/e1/4.html

# CHAPTER 4: RESULTS AND DISCUSSION

## PROJECT DESCRIPTION

The project entitled “Optimization of a Blockchain-Based Verification Algorithm for Tamper-Resistant Academic Credentials” focuses on the implementation and evaluation of a blockchain-based algorithm for verifying academic credentials. The prototype was developed primarily as an experimental platform for executing, testing, and measuring the performance of the proposed verification algorithm rather than as a production-ready academic records management system.

The prototype uses cryptographic hashing, digital signatures, and a permissioned blockchain network through Hyperledger Fabric. These technologies are integrated to provide a process for registering academic credentials, storing their tamper-evident representations, and verifying submitted credentials.

The prototype provides three main functions. First, the Credential Registration function allows an authorized administrator to enter sample academic credential information. The system generates a cryptographic hash from the credential data and applies a digital signature before the corresponding verification information is submitted to the blockchain network.

Second, the Credential Verification function allows a verifier to submit a credential or credential identifier for verification. The system retrieves the corresponding stored hash from the blockchain, generates a new hash from the submitted credential data, and compares the generated hash with the stored hash. The digital signature is also validated when the hash comparison indicates a possible match.

Third, the Tamper Detection function identifies changes made to a credential after its original registration. When the submitted credential produces a hash that does not match the stored blockchain hash, the system identifies the credential as invalid or tampered. This allows the algorithm to detect unauthorized modifications to the academic record.

The prototype uses a simple web-based interface to allow users to interact with the algorithm. The interface is intentionally designed with basic functions because the primary purpose of the project is to demonstrate and measure the optimized verification algorithm. The user interface therefore serves as a means of inputting records, submitting verification requests, and displaying verification results.

The implementation and evaluation of the prototype are based on the algorithmic structure established in Chapter 3. The main performance measures include verification accuracy, tamper detection rate, verification time, hash computation time, signature validation time, chaincode execution time, and other relevant processing measurements. These measurements are used to determine the effectiveness and efficiency of the proposed optimized algorithm.

## PROJECT STRUCTURE

The proposed prototype follows a layered architecture composed of four major layers: the Client Layer, Application Layer, Blockchain Layer, and Database Layer. Each layer performs a specific function while working together to execute the academic credential verification algorithm.

#### 4.2.1 Client Layer – Web Interface

The Client Layer serves as the user-facing component of the prototype. It provides a simple web interface through which authorized users can interact with the credential verification process.

The web interface provides the following functions:

- **Credential Registration** – Allows an administrator to enter sample academic credential information for registration.
- **Verification Request** – Allows a verifier, such as an employer or institution, to submit a credential verification request.
- **Verification Result Display** – Displays the result of the verification process, such as “Verified,” “Invalid,” or “Tampered.”
- **Credential Information Display** – Displays the necessary non-sensitive credential information required for the testing process.

HTML, CSS, and JavaScript are used to develop the interface. The design is intentionally kept simple because the web interface is not the primary focus of the study. Instead, it provides a convenient platform for executing and observing the proposed algorithm.

#### 4.2.2 Application Layer – Backend Services

The Application Layer acts as the communication component between the web interface and the blockchain network. It receives requests from the client layer and prepares the required information before invoking the appropriate blockchain functions.

The backend performs the following tasks:

- Receives HTTP requests from the web interface.
- Validates and prepares credential information.
- Generates or prepares the data required for cryptographic hashing.
- Coordinates digital signature generation and validation.
- Sends registration and verification requests to the Hyperledger Fabric network.
- Retrieves verification results from the blockchain layer.
- Returns the result to the web interface.

JavaScript is used as the primary programming language for the backend implementation. This provides a consistent programming environment with the chaincode and testing components.

#### 4.2.3 Blockchain Layer – Hyperledger Fabric Network

The Blockchain Layer is the main component responsible for tamper-resistant credential verification. The prototype uses a permissioned Hyperledger Fabric network to execute the verification-related transactions.

The blockchain layer consists of the following components:

- **Peers** – Execute chaincode and maintain copies of the distributed ledger.
- **Ordering Service** – Organizes submitted transactions and places them into blocks.
- **Certificate Authority (CA)** – Manages identities and cryptographic credentials within the permissioned network.
- **Chaincode** – Implements the main blockchain-based verification logic, including storing, retrieving, and comparing credential hashes.

During credential registration, the credential hash and related verification information are submitted to the blockchain. During verification, the stored hash is retrieved and compared with the newly generated hash of the submitted credential.

#### 4.2.4 Database Layer – MongoDB

The Database Layer uses MongoDB to store supporting metadata and non-sensitive credential information required by the prototype.

MongoDB also serves as part of the traditional verification baseline used for comparison. This allows the researchers to compare the processing performance of the blockchain-based verification algorithm with a centralized database-based approach.

The database layer does not replace the blockchain's role in maintaining tamper-resistant verification information. Instead, it provides supporting data storage and a baseline environment for the experimental comparison.

Overall, the four-layer architecture allows the researchers to separate the user interface, application processing, blockchain verification, and supporting database functions. This separation also makes it possible to measure the performance of the verification algorithm independently from the visual design of the prototype.

## IMPLEMENTATION AND PSEUDO CODE

The implementation of the proposed prototype follows the algorithmic structure presented in Chapter 3. The implementation focuses on credential registration, cryptographic processing, blockchain storage, credential verification, and tamper detection.

The prototype was implemented using a web-based interface connected to backend services and a Hyperledger Fabric blockchain network. MongoDB was used to support the traditional verification baseline and to store non-sensitive credential metadata.

#### 4.3.1 Credential Registration

During credential registration, the administrator enters the required academic credential information through the web interface. The backend validates the submitted information and prepares it for cryptographic processing.

The credential data is converted into a consistent format before a SHA-256 hash is generated. The hash serves as the digital representation of the credential data. A digital signature is then applied to provide authenticity verification.

The resulting hash and signature information are submitted to the blockchain through the appropriate chaincode function.

#### 4.3.2 Credential Verification

During verification, a verifier submits a credential or credential identifier through the web interface. The backend retrieves the corresponding verification information from the blockchain.

The system generates a new hash from the submitted credential data. The newly generated hash is then compared with the hash stored on the blockchain.

If the hashes do not match, the credential is immediately classified as invalid or tampered. If the hashes match, the system proceeds to digital signature validation.

If the digital signature is valid, the credential is classified as verified. Otherwise, the system returns an invalid signature result.

#### 4.3.3 Pseudocode for Credential Registration

*Figure 4: **Pseudocode for Credential Registration*

#### 4.3.4 Pseudocode for Credential Verification

*Figure 5: **Pseudocode for Credential Verification*

#### 4.3.5 Pseudocode for Traditional Verification Baseline

*Figure 6: **Pseudocode for Traditional Verification Baseline*

The pseudocode represents the main processing steps used during the experimental evaluation. The optimized verification process prioritizes hash comparison before digital signature validation so that unnecessary signature validation can be avoided when the submitted credential has already failed the hash comparison.

## ALGORITHM DESCRIPTION

The proposed verification algorithm is designed to determine whether an academic credential is authentic, valid, or has been modified after registration. It combines cryptographic hashing, digital signatures, and blockchain storage.

The algorithm consists of two major processes: credential registration and credential verification.

During registration, the academic credential is first validated and normalized. A cryptographic hash is then generated from the credential data. The issuing institution applies a digital signature to the appropriate verification data. The resulting hash and signature are submitted to the Hyperledger Fabric network and stored through the chaincode.

During verification, the submitted credential is processed using the same hashing procedure. The system retrieves the previously registered hash from the blockchain and compares it with the newly generated hash.

The algorithm uses hash comparison as an early verification condition. If the hashes do not match, the system immediately identifies the submitted credential as invalid or tampered. This prevents the system from performing unnecessary digital signature validation for records that have already failed the integrity check.

If the hashes match, the algorithm proceeds to digital signature validation. A valid signature indicates that the credential corresponds to the registered issuer and that the verification requirements have been satisfied. The system then returns a verified result.

The optimization therefore focuses on reducing unnecessary computational operations during the verification process while maintaining the required integrity and authenticity checks. The performance of this approach is evaluated using verification time, hash computation time, signature validation time, chaincode execution time, accuracy, and tamper detection rate.

The algorithm can be summarized as follows:

- Receive academic credential.
- Validate and normalize the credential data.
- Generate the credential hash.
- Register the hash and digital signature on the blockchain.
- Receive a verification request.
- Retrieve the stored blockchain hash.
- Generate a new hash from the submitted credential.
- Compare the stored and generated hashes.
- If the hashes differ, classify the credential as invalid or tampered.
- If the hashes match, validate the digital signature.
- If the signature is valid, classify the credential as verified.
- If the signature is invalid, classify the credential as invalid.
- Record the processing measurements for evaluation.


