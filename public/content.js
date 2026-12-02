// Study content for the tutor. It was written for this project in its own
// words. It is not official CompTIA material and is not endorsed by CompTIA.
//
// Each question has a rubric: a list of ideas a right answer must contain.
// An idea is present when any one of its terms appears in the answer as
// whole words. A term ending in "*" matches any word that starts with it,
// so "hash*" matches "hash", "hashes" and "hashing".

export const lessons = [
  {
    id: 'crypto',
    title: 'Cryptography basics',
    summary: 'How keys, hashes and signatures keep data secret and prove it was not changed.',
    sections: [
      {
        heading: 'Symmetric encryption: one shared key',
        body: [
          'Symmetric encryption uses one secret key. The same key locks the data and unlocks it, so both people need a copy.',
          'It is fast, which makes it the right tool for large amounts of data. AES is the standard you will see most often.',
          'The hard part is getting the key to the other person without anyone else seeing it. This is called key exchange, or key distribution.',
        ],
      },
      {
        heading: 'Asymmetric encryption: a public key and a private key',
        body: [
          'Asymmetric encryption gives each person a key pair. You share the public key with anyone. You never share the private key.',
          'Whatever one key of the pair locks, only the other key unlocks. To send Bob a secret, you encrypt it with Bob\'s public key. Only Bob\'s private key can open it.',
          'Asymmetric encryption is slower than symmetric encryption. Secure websites use it at the start of a connection to agree on a shared symmetric key, then switch to that faster key for the rest. RSA and elliptic-curve cryptography (ECC) are common asymmetric methods.',
        ],
      },
      {
        heading: 'Hashing: a one-way fingerprint',
        body: [
          'A hash function turns any input into a short value of fixed length, called a hash or digest. You cannot turn the hash back into the input.',
          'The same input always gives the same hash. Changing one character of the input gives a completely different hash. That makes hashes useful for checking that a file was not changed.',
          'Websites should store a hash of your password, not the password itself. They add a random value called a salt to each password before hashing it. Two people with the same password then get different hashes, and lists of precomputed hashes stop working.',
          'SHA-256 is a common hash function. MD5 and SHA-1 are no longer safe for security uses.',
        ],
      },
      {
        heading: 'Digital signatures: proof of who sent it',
        body: [
          'A digital signature proves who sent a message and that nobody changed it on the way.',
          'The sender signs a hash of the message with their own private key. Anyone with the sender\'s public key can check the signature.',
          'Because only the sender holds the private key, they cannot credibly deny sending a message they signed. This is called non-repudiation.',
        ],
      },
    ],
  },
  {
    id: 'social',
    title: 'Social engineering',
    summary: 'How attackers trick people instead of breaking technology, and how to spot it.',
    sections: [
      {
        heading: 'What social engineering is',
        body: [
          'Social engineering means tricking a person into giving up information or access. It goes around the technology instead of through it.',
          'Attackers lean on urgency, authority, fear, curiosity and the wish to be helpful. A message that says "do this now, or else" is a warning sign in itself.',
          'The best defence is to slow down and check the request through a channel you already trust, such as a phone number you looked up yourself.',
        ],
      },
      {
        heading: 'Phishing and its relatives',
        body: [
          'Phishing is a fake message, usually an email, that tries to make you click a link, open an attachment or type in your password.',
          'Spear phishing is phishing aimed at one person or team. It uses real details, such as a manager\'s name or a current project, to look genuine. Whaling is spear phishing aimed at senior executives.',
          'Smishing is phishing by text message. Vishing is phishing by voice, over a phone call.',
          'In business email compromise, an attacker uses or imitates a real business email account. A common example asks the finance team to pay a supplier\'s invoice into a new bank account.',
        ],
      },
      {
        heading: 'Pretexting: the made-up story',
        body: [
          'A pretext is the believable story an attacker invents to make a request seem normal. For example: "I\'m from the IT help desk. We\'re resetting accounts, so please read me the code we just texted you."',
          'Real IT staff never need your password or a sign-in code. If a request feels odd, end the conversation and contact the person or team through a number or address you already know.',
        ],
      },
      {
        heading: 'Physical tricks',
        body: [
          'Tailgating is following someone with access through a secure door without badging in. When the employee knowingly holds the door, it is often called piggybacking.',
          'Shoulder surfing is watching someone type a password or PIN, either in person or through a camera.',
          'Defences include not holding secure doors for people you don\'t know, and screening your keypad and screen in public places.',
        ],
      },
    ],
  },
];

export const questions = [
  {
    id: 'sym-key-sharing',
    lesson: 'crypto',
    topic: 'Symmetric encryption',
    prompt: 'Symmetric encryption uses the same key to encrypt and decrypt. What is the hardest part of using it with someone you have never met?',
    rubric: [
      {
        idea: 'getting the key to them safely',
        terms: ['shar*', 'exchang*', 'distribut*', 'deliver*', 'send*', 'transfer*', 'get* the key', 'pass* the key'],
      },
    ],
    modelAnswer: 'Sharing the key with them safely.',
    explanation: 'Both sides need the same secret key, so you have to get it to the other person without anyone else seeing it. That problem is called key exchange.',
  },
  {
    id: 'asym-encrypt-for-bob',
    lesson: 'crypto',
    topic: 'Asymmetric encryption',
    prompt: 'You want to send Bob a message that only Bob can read. Which key do you encrypt it with?',
    rubric: [
      { idea: "Bob's key, not yours", terms: ['bob', 'bobs', 'recipient', 'receiver', 'his', 'their'] },
      { idea: 'the public key', terms: ['public'] },
    ],
    modelAnswer: "Bob's public key.",
    explanation: "Encrypt it with Bob's public key. Anyone can lock a message with it, but only Bob's private key can unlock it.",
  },
  {
    id: 'asym-decrypt',
    lesson: 'crypto',
    topic: 'Asymmetric encryption',
    prompt: 'Bob receives a message that was encrypted with his public key. Which key does he use to decrypt it?',
    rubric: [{ idea: 'the private key', terms: ['private'] }],
    modelAnswer: 'His private key.',
    explanation: 'Bob decrypts it with his private key. It is the only key that can undo what his public key locked, and he never shares it.',
  },
  {
    id: 'hash-passwords',
    lesson: 'crypto',
    topic: 'Hashing',
    prompt: 'A website keeps a one-way fingerprint of your password instead of the password itself. What is that kind of function called?',
    rubric: [{ idea: 'a hash function', terms: ['hash*'] }],
    modelAnswer: 'A hash function.',
    explanation: 'It is a hash function. The site hashes what you type and compares the result to the stored hash, so it never needs to keep your actual password.',
  },
  {
    id: 'hash-salt',
    lesson: 'crypto',
    topic: 'Hashing',
    prompt: 'Two users pick the same password. What random value is added to each password before hashing, so their stored hashes come out different?',
    rubric: [{ idea: 'a salt', terms: ['salt*'] }],
    modelAnswer: 'A salt.',
    explanation: 'A salt. Each password gets its own random salt before hashing, so matching passwords get different hashes and precomputed hash lists stop working.',
  },
  {
    id: 'sig-keys',
    lesson: 'crypto',
    topic: 'Digital signatures',
    prompt: 'Alice digitally signs a message. Which key does she sign it with, and which key do other people use to check the signature?',
    rubric: [
      { idea: 'she signs with her private key', terms: ['private'] },
      { idea: 'others check it with her public key', terms: ['public'] },
    ],
    modelAnswer: 'She signs with her private key, and others check it with her public key.',
    explanation: 'Alice signs with her private key, which only she holds. Anyone can check the signature with her public key.',
  },
  {
    id: 'spear-phishing',
    lesson: 'social',
    topic: 'Phishing',
    prompt: 'An email written just for you mentions your manager by name and a real project, and asks you to open an attached invoice. What is this targeted kind of phishing called?',
    rubric: [{ idea: 'spear phishing', terms: ['spear*'] }],
    modelAnswer: 'Spear phishing.',
    explanation: 'This is spear phishing: phishing aimed at one person, using real details to look genuine. When the target is a senior executive, it is called whaling.',
  },
  {
    id: 'smishing',
    lesson: 'social',
    topic: 'Smishing and vishing',
    prompt: 'What do you call phishing that arrives as a text message?',
    rubric: [{ idea: 'smishing', terms: ['smish*', 'sms phish*'] }],
    modelAnswer: 'Smishing.',
    explanation: 'Smishing. The name comes from SMS, the technology behind text messages.',
  },
  {
    id: 'vishing',
    lesson: 'social',
    topic: 'Smishing and vishing',
    prompt: 'What do you call phishing done over a voice phone call?',
    rubric: [{ idea: 'vishing', terms: ['vish*', 'voice phish*'] }],
    modelAnswer: 'Vishing.',
    explanation: 'Vishing, short for voice phishing. If a caller pressures you, hang up and call back on a number you looked up yourself.',
  },
  {
    id: 'pretext',
    lesson: 'social',
    topic: 'Pretexting',
    prompt: 'An attacker invents a believable story, such as a fake IT support ticket, to get you to hand over information. What is the made-up story called?',
    rubric: [{ idea: 'a pretext', terms: ['pretext*'] }],
    modelAnswer: 'A pretext.',
    explanation: 'It is called a pretext, and using one is pretexting. Real IT staff never need your password or a sign-in code.',
  },
  {
    id: 'tailgating',
    lesson: 'social',
    topic: 'Physical tricks',
    prompt: 'Someone without a badge walks through a locked office door right behind an employee. What is this called?',
    rubric: [
      {
        idea: 'tailgating or piggybacking',
        terms: ['tailgat*', 'tail gat*', 'piggyback*', 'piggy back*'],
      },
    ],
    modelAnswer: 'Tailgating.',
    explanation: 'This is tailgating. When the employee knowingly holds the door open, it is often called piggybacking.',
  },
  {
    id: 'shoulder-surfing',
    lesson: 'social',
    topic: 'Physical tricks',
    prompt: 'What is it called when someone watches over your shoulder as you type a password or PIN?',
    rubric: [{ idea: 'shoulder surfing', terms: ['shoulder surf*'] }],
    modelAnswer: 'Shoulder surfing.',
    explanation: 'Shoulder surfing. Shield the keypad with your hand, and use a privacy screen on a laptop in public places.',
  },
];
