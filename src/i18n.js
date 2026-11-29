// Every user-facing string in the app lives here. If a screen needs a label,
// add it to BOTH languages. There is no English-only fallback path.
//
// hi = Hindi (Devanagari), en = English.

export const LANGUAGES = [
  { code: 'hi', label: 'हिंदी' },
  { code: 'en', label: 'English' },
]

export const strings = {
  // ---- app shell ----
  // The brand name is always English and is NOT translated - it lives in
  // src/components/Logo.jsx as BRAND_NAME.
  tagline: { hi: 'दूध, पशु और खर्च का हिसाब', en: 'Milk, animals and money' },
  appName: { hi: "Mishra's Dairy Farm", en: "Mishra's Dairy Farm" },
  loading: { hi: 'लोड हो रहा है…', en: 'Loading…' },
  save: { hi: 'सेव करें', en: 'Save' },
  saving: { hi: 'सेव हो रहा है…', en: 'Saving…' },
  cancel: { hi: 'रद्द करें', en: 'Cancel' },
  delete: { hi: 'हटाएँ', en: 'Delete' },
  edit: { hi: 'बदलें', en: 'Edit' },
  add: { hi: 'जोड़ें', en: 'Add' },
  close: { hi: 'बंद करें', en: 'Close' },
  back: { hi: 'वापस', en: 'Back' },
  today: { hi: 'आज', en: 'Today' },
  yesterday: { hi: 'कल', en: 'Yesterday' },
  date: { hi: 'तारीख', en: 'Date' },
  note: { hi: 'टिप्पणी', en: 'Note' },
  optional: { hi: 'वैकल्पिक', en: 'optional' },
  total: { hi: 'कुल', en: 'Total' },
  all: { hi: 'सभी', en: 'All' },
  none: { hi: 'कोई नहीं', en: 'None' },
  confirmDelete: { hi: 'पक्का हटाना है?', en: 'Delete this for sure?' },
  noData: { hi: 'अभी कोई जानकारी नहीं', en: 'Nothing recorded yet' },
  offlineBanner: {
    hi: 'इंटरनेट नहीं है — जानकारी फ़ोन में सेव हो रही है, बाद में अपने आप भेज दी जाएगी।',
    en: 'No internet — saving on this phone, will sync automatically later.',
  },
  offlineBannerSimple: {
    hi: 'इंटरनेट नहीं है — जानकारी फ़ोन में सेव हो रही है, बाद में अपने आप भेज दी जाएगी।',
    en: 'No internet. Saving on this phone — it will be sent later automatically.',
  },

  // ---- nav ----
  navHome: { hi: 'होम', en: 'Home' },
  navMilk: { hi: 'दूध', en: 'Milk' },
  navAnimals: { hi: 'पशु', en: 'Animals' },
  navMoney: { hi: 'हिसाब', en: 'Money' },
  navReports: { hi: 'रिपोर्ट', en: 'Reports' },

  // ---- login ----
  loginTitle: { hi: 'लॉग इन करें', en: 'Sign in' },
  email: { hi: 'ईमेल', en: 'Email' },
  password: { hi: 'पासवर्ड', en: 'Password' },
  loginBtn: { hi: 'लॉग इन', en: 'Sign in' },
  logout: { hi: 'लॉग आउट', en: 'Sign out' },
  loginError: { hi: 'नाम या पासवर्ड ग़लत है', en: 'Wrong name or password' },
  loginOffline: {
    hi: 'इंटरनेट नहीं है। कनेक्शन जाँचें और दोबारा कोशिश करें।',
    en: 'No internet. Check your connection and try again.',
  },
  loginTooMany: {
    hi: 'बहुत बार ग़लत कोशिश हुई। कुछ देर बाद कोशिश करें।',
    en: 'Too many attempts. Please wait a while and try again.',
  },
  loginHint: {
    hi: 'लॉग इन मालिक बनाता है। मालिक से अपना ईमेल और पासवर्ड ले लें।',
    en: 'The farm owner creates logins. Ask the owner for your name and password.',
  },
  demoMode: { hi: 'सिर्फ़ इस फ़ोन में', en: 'This phone only' },
  demoModeHint: {
    hi: 'जानकारी सिर्फ़ इस फ़ोन में रहेगी।',
    en: 'Data stays on this phone only.',
  },

  // ---- dashboard ----
  todayMilk: { hi: 'आज का दूध', en: "Today's milk" },
  morning: { hi: 'सुबह', en: 'Morning' },
  evening: { hi: 'शाम', en: 'Evening' },
  needsCare: { hi: 'ध्यान चाहिए', en: 'Needs care' },
  thisMonthExpense: { hi: 'इस महीने का खर्च', en: 'Spent this month' },
  thisMonthIncome: { hi: 'इस महीने की आमदनी', en: 'Earned this month' },
  quickAddMilk: { hi: 'दूध दर्ज करें', en: 'Add milk' },
  quickAddExpense: { hi: 'खर्च दर्ज करें', en: 'Add expense' },
  quickAddIncome: { hi: 'आमदनी दर्ज करें', en: 'Add income' },
  litresShort: { hi: 'ली', en: 'L' },

  // ---- animals ----
  animals: { hi: 'पशु', en: 'Animals' },
  addAnimal: { hi: 'नया पशु', en: 'New animal' },
  tagNo: { hi: 'टैग नंबर', en: 'Tag number' },
  animalName: { hi: 'नाम', en: 'Name' },
  animalType: { hi: 'प्रकार', en: 'Type' },
  breed: { hi: 'नस्ल', en: 'Breed' },
  dob: { hi: 'जन्म तारीख', en: 'Date of birth' },
  age: { hi: 'उम्र', en: 'Age' },
  cow: { hi: 'गाय', en: 'Cow' },
  buffalo: { hi: 'भैंस', en: 'Buffalo' },
  calf: { hi: 'बछड़ा/बछड़ी', en: 'Calf' },
  bull: { hi: 'साँड़', en: 'Bull' },
  calfOfCow: { hi: 'बछड़ा (गाय का)', en: 'Cow calf' },
  calfOfBuffalo: { hi: 'बछड़ा (भैंस का)', en: 'Buffalo calf' },
  calfKind: { hi: 'बछड़ा किसका', en: 'Calf of' },
  parent: { hi: 'माँ / माता-पिता', en: 'Parent' },
  parentHint: {
    hi: 'अगर यह किसी पशु का बच्चा है तो उसे चुनें। न हो तो “कोई नहीं” रहने दें।',
    en: 'Pick the mother if this animal was born here. Leave "None" otherwise.',
  },
  noParent: { hi: 'कोई नहीं', en: 'None' },
  children: { hi: 'बच्चे', en: 'Offspring' },

  // ---- purchase info (informational, never counted in profit) ----
  purchaseInfo: { hi: 'खरीद की जानकारी', en: 'Purchase details' },
  purchasePrice: { hi: 'खरीद की कीमत (₹)', en: 'Purchase price (₹)' },
  purchaseDate: { hi: 'खरीद की तारीख', en: 'Purchase date' },
  notInProfit: { hi: 'मुनाफ़े में नहीं जुड़ेगा', en: 'not counted in profit' },
  purchaseHint: {
    hi: 'यह सिर्फ़ जानकारी के लिए है — पशु खरीदने का पैसा महीने के खर्च या मुनाफ़े में नहीं जुड़ेगा।',
    en: 'This is for information only — the purchase price is never added to monthly expenses or profit.',
  },

  // ---- destructive actions, stated plainly ----
  deleteAnimal: { hi: 'यह पशु हमेशा के लिए हटाएँ', en: 'Delete this animal permanently' },
  deleteAnimalNote: {
    hi: 'हटाने पर इस पशु का पूरा रिकॉर्ड (दूध, खर्च, देखभाल) भी हट जाएगा। इसकी जगह “बेच दिया” या “मर गया” चुनना बेहतर है — तब हिसाब सुरक्षित रहता है।',
    en: 'This also deletes its milk, expense and care records. Choosing "Sold" or "Died" instead keeps the history intact.',
  },
  confirmDeleteAnimal: {
    hi: '{name} और उसका पूरा रिकॉर्ड हमेशा के लिए हट जाएगा। पक्का करना है?',
    en: 'Delete {name} and all their records permanently?',
  },
  confirmDeleteExpense: {
    hi: '₹{amount} का यह खर्च हटाना है? महीने का हिसाब बदल जाएगा।',
    en: 'Delete this ₹{amount} expense? The monthly total will change.',
  },
  confirmDeleteIncome: {
    hi: '₹{amount} की यह आमदनी हटानी है? महीने का हिसाब बदल जाएगा।',
    en: 'Delete this ₹{amount} income entry? The monthly total will change.',
  },
  status: { hi: 'स्थिति', en: 'Status' },
  statusHealthy: { hi: 'स्वस्थ', en: 'Healthy' },
  statusIll: { hi: 'बीमार', en: 'Ill' },
  statusNeedsCare: { hi: 'ध्यान चाहिए', en: 'Needs care' },
  statusPregnant: { hi: 'गर्भवती', en: 'Pregnant' },
  statusDry: { hi: 'सूखा (दूध बंद)', en: 'Dry' },
  statusSold: { hi: 'बेच दिया', en: 'Sold' },
  statusDied: { hi: 'मर गया', en: 'Died' },

  // ---- reproduction / lactation flags ----
  milkCycle: { hi: 'दूध और प्रजनन', en: 'Milk & breeding' },
  lactating: { hi: 'दूध दे रही है', en: 'Lactating' },
  notLactating: { hi: 'दूध नहीं दे रही', en: 'Not lactating' },
  pregnant: { hi: 'गर्भवती', en: 'Pregnant' },
  notPregnant: { hi: 'गर्भवती नहीं', en: 'Not pregnant' },
  yes: { hi: 'हाँ', en: 'Yes' },
  no: { hi: 'नहीं', en: 'No' },
  calvingDate: { hi: 'बच्चा होने की तारीख', en: 'Calving date' },
  expectedCalving: { hi: 'बच्चा होने की संभावित तारीख', en: 'Expected calving' },
  daysToCalving: { hi: 'दिन बाकी', en: 'days to go' },
  lastCalving: { hi: 'पिछला बच्चा', en: 'Last calving' },
  lactationNo: { hi: 'कौन-सा बच्चा (लैक्टेशन)', en: 'Lactation number' },
  monthsPregnant: { hi: 'गर्भ (महीने)', en: 'Months pregnant' },
  dryOffDate: { hi: 'दूध बंद करने की तारीख', en: 'Dry-off date' },
  dueForDryOff: { hi: 'दूध बंद करने का समय', en: 'Due for dry-off' },
  closeToCalving: { hi: 'बच्चा नज़दीक', en: 'Calving soon' },
  statusNote: { hi: 'स्थिति की जानकारी', en: 'Status note' },
  statusUpdated: { hi: 'स्थिति बदली', en: 'Status updated' },
  breedHint: {
    hi: 'जैसे: HF, जर्सी, मुर्रा, साहीवाल, गिर',
    en: 'e.g. HF, Jersey, Murrah, Sahiwal, Gir',
  },
  ageYearsMonths: { hi: '{y} साल {m} महीने', en: '{y}y {m}m' },
  animalDetail: { hi: 'पशु का ब्यौरा', en: 'Animal details' },
  careTimeline: { hi: 'देखभाल का रिकॉर्ड', en: 'Care history' },
  milkHistory: { hi: 'दूध का रिकॉर्ड', en: 'Milk history' },
  costOfKeeping: { hi: 'इस पशु पर खर्च', en: 'Cost of keeping' },
  lifetimeMilk: { hi: 'कुल दूध', en: 'Total milk' },
  activeAnimals: { hi: 'सक्रिय पशु', en: 'Active animals' },
  filterByStatus: { hi: 'स्थिति से छाँटें', en: 'Filter by status' },
  markStatus: { hi: 'स्थिति बदलें', en: 'Change status' },
  animalCount: { hi: 'पशु', en: 'animals' },

  // ---- milk ----
  milk: { hi: 'दूध', en: 'Milk' },
  milkEntry: { hi: 'दूध दर्ज करें', en: 'Milk entry' },
  session: { hi: 'समय', en: 'Session' },
  litres: { hi: 'लीटर', en: 'Litres' },
  fat: { hi: 'फैट', en: 'Fat' },
  rate: { hi: 'भाव (₹/ली)', en: 'Rate (₹/L)' },
  amount: { hi: 'रकम', en: 'Amount' },
  soldTo: { hi: 'किसे बेचा', en: 'Sold to' },
  bulkTank: { hi: 'पूरा दूध (एक साथ)', en: 'Whole tank (all together)' },
  perAnimal: { hi: 'हर पशु अलग', en: 'Per animal' },
  entryMode: { hi: 'कैसे दर्ज करें', en: 'How to record' },
  sold: { hi: 'बेचा', en: 'Sold' },
  homeUse: { hi: 'घर में इस्तेमाल', en: 'Home use' },
  addAnother: { hi: 'और जोड़ें', en: 'Add another' },
  milkSaved: { hi: 'दूध सेव हो गया', en: 'Milk saved' },
  selectAnimal: { hi: 'पशु चुनें', en: 'Select animal' },
  noMilkYet: { hi: 'आज का दूध दर्ज नहीं है', en: 'No milk recorded today' },
  milkRecords: { hi: 'दूध का पूरा रिकॉर्ड', en: 'All milk records' },
  allRecords: { hi: 'पुराना रिकॉर्ड', en: 'Past records' },
  byDay: { hi: 'दिन से', en: 'By day' },
  allAnimals: { hi: 'सभी पशु', en: 'All animals' },
  whichAnimal: { hi: 'किस पशु का दूध', en: 'Which animal' },
  search: { hi: 'खोजें', en: 'Search' },
  searchMilkPlaceholder: {
    hi: 'नाम, टैग, रकम या खरीदार लिखें',
    en: 'Name, tag, amount or buyer',
  },
  totalMilk: { hi: 'कुल दूध', en: 'Total milk' },
  noMatch: { hi: 'कुछ नहीं मिला', en: 'Nothing matched' },
  tapEditHint: {
    hi: 'किसी रिकॉर्ड पर ✎ दबाकर उसे बदलें या हटाएँ।',
    en: 'Tap ✎ on a record to change or delete it.',
  },
  editMilk: { hi: 'दूध का रिकॉर्ड बदलें', en: 'Edit milk entry' },
  deleteMilkEntry: { hi: 'यह दूध का रिकॉर्ड हटाएँ', en: 'Delete this milk entry' },
  deleteMilkNote: {
    hi: 'इससे आज का और महीने का दूध कम हो जाएगा।',
    en: "This removes it from today's and the month's totals.",
  },
  confirmDeleteMilk: {
    hi: '{when} का {litres} लीटर दूध हटाना है? हिसाब बदल जाएगा।',
    en: 'Delete the {litres} L entry from {when}? The totals will change.',
  },
  onlyOwnerEdit: {
    hi: 'सिर्फ़ मालिक दर्ज किया हुआ दूध बदल या हटा सकता है।',
    en: 'Only an owner can edit or delete recorded milk.',
  },
  roleSuperOwner: { hi: 'सुपर मालिक', en: 'Super owner' },

  // ---- money ----
  money: { hi: 'हिसाब', en: 'Money' },
  expense: { hi: 'खर्च', en: 'Expense' },
  income: { hi: 'आमदनी', en: 'Income' },
  addExpense: { hi: 'खर्च जोड़ें', en: 'Add expense' },
  addIncome: { hi: 'आमदनी जोड़ें', en: 'Add income' },
  category: { hi: 'श्रेणी', en: 'Category' },
  scope: { hi: 'किसके लिए', en: 'For' },
  scopeShared: { hi: 'पूरे फार्म का (साझा)', en: 'Whole farm (shared)' },
  scopeAnimal: { hi: 'एक पशु का', en: 'One animal' },
  amountRs: { hi: 'रकम (₹)', en: 'Amount (₹)' },
  source: { hi: 'स्रोत', en: 'Source' },
  // expense categories
  catFeed: { hi: 'चारा/दाना', en: 'Feed' },
  catFodder: { hi: 'हरा चारा', en: 'Fodder' },
  catMedicine: { hi: 'दवा', en: 'Medicine' },
  catVet: { hi: 'पशु डॉक्टर', en: 'Vet' },
  catLabour: { hi: 'मज़दूरी', en: 'Labour' },
  catElectricity: { hi: 'बिजली', en: 'Electricity' },
  catTransport: { hi: 'ढुलाई', en: 'Transport' },
  catEquipment: { hi: 'औज़ार/सामान', en: 'Equipment' },
  catOther: { hi: 'अन्य', en: 'Other' },
  // income sources
  srcMilk: { hi: 'दूध की बिक्री', en: 'Milk sale' },
  srcAnimalSale: { hi: 'पशु बेचा', en: 'Animal sale' },
  srcOther: { hi: 'अन्य', en: 'Other' },

  // ---- care events ----
  care: { hi: 'देखभाल', en: 'Care' },
  addCare: { hi: 'देखभाल दर्ज करें', en: 'Add care event' },
  careType: { hi: 'क्या हुआ', en: 'What happened' },
  careVaccination: { hi: 'टीका', en: 'Vaccination' },
  careIllness: { hi: 'बीमारी', en: 'Illness' },
  careTreatment: { hi: 'इलाज', en: 'Treatment' },
  careAI: { hi: 'कृत्रिम गर्भाधान (AI)', en: 'Insemination (AI)' },
  carePregnancyCheck: { hi: 'गर्भ जाँच', en: 'Pregnancy check' },
  careCalving: { hi: 'बच्चा हुआ', en: 'Calving' },
  careDryOff: { hi: 'दूध बंद किया', en: 'Dry off' },
  details: { hi: 'ब्यौरा', en: 'Details' },
  cost: { hi: 'खर्च (₹)', en: 'Cost (₹)' },
  nextDue: { hi: 'अगली तारीख', en: 'Next due date' },
  dueSoon: { hi: 'जल्दी करना है', en: 'Due soon' },
  overdue: { hi: 'तारीख निकल गई', en: 'Overdue' },

  // ---- reports ----
  reports: { hi: 'रिपोर्ट', en: 'Reports' },
  thisMonth: { hi: 'इस महीने', en: 'This month' },
  lastMonth: { hi: 'पिछले महीने', en: 'Last month' },
  byMonth: { hi: 'महीने से', en: 'By month' },
  byYear: { hi: 'साल से', en: 'By year' },
  thisYear: { hi: 'इस साल', en: 'This year' },
  lastYear: { hi: 'पिछले साल', en: 'Last year' },
  filterByAnimal: { hi: 'किस पशु का हिसाब', en: 'Whose numbers' },
  wholeFarm: { hi: 'पूरा फार्म', en: 'Whole farm' },
  milkPeriod: { hi: 'दूध', en: 'Milk' },
  sharedShare: { hi: 'साझा हिस्सा', en: 'shared share' },
  ownExpenses: { hi: 'अपना खर्च', en: 'own expenses' },
  bulkNotIncluded: {
    hi: 'ध्यान दें: {litres} लीटर दूध पूरे टैंक का दर्ज है, वह किसी पशु के नाम नहीं जुड़ा — इसलिए इस पशु की आमदनी कम दिख सकती है। सही हिसाब के लिए दूध पशु के हिसाब से दर्ज करें।',
    en: 'Note: {litres} L was recorded as a bulk tank total, so it is not linked to this animal — its income may look lower than reality. Record milk per animal for an accurate figure.',
  },
  tapAnimalHint: {
    hi: 'किसी पशु पर दबाकर उसका अलग हिसाब देखें।',
    en: 'Tap an animal to see its own numbers.',
  },
  backToWholeFarm: { hi: 'पूरे फार्म का हिसाब देखें', en: 'Back to whole farm' },
  profit: { hi: 'मुनाफ़ा', en: 'Profit' },
  loss: { hi: 'घाटा', en: 'Loss' },
  milkThisMonth: { hi: 'इस महीने का दूध', en: 'Milk this month' },
  expensesByCategory: { hi: 'श्रेणी के हिसाब से खर्च', en: 'Expenses by category' },
  perAnimalProfit: { hi: 'पशु के हिसाब से फायदा', en: 'Profit per animal' },
  sharedExpenses: { hi: 'साझा खर्च', en: 'Shared expenses' },
  sharedShareNote: {
    hi: 'साझा खर्च बराबर बाँटा गया है',
    en: 'Shared expenses split equally',
  },
  bulkMilkNote: {
    hi: '{litres} लीटर दूध एक साथ (पूरे टैंक का) दर्ज है, इसलिए वह किसी एक पशु के नाम नहीं जुड़ा। हर पशु का फायदा देखने के लिए दूध पशु के हिसाब से दर्ज करें।',
    en: '{litres} L was recorded as a bulk tank total, so it is not linked to any animal. Record milk per animal to see profit for each one.',
  },
  avgRate: { hi: 'औसत भाव', en: 'Average rate' },
  noReportsYet: {
    hi: 'रिपोर्ट के लिए पहले कुछ दर्ज करें',
    en: 'Record some entries to see reports',
  },

  // ---- settings ----
  settings: { hi: 'सेटिंग', en: 'Settings' },
  language: { hi: 'भाषा', en: 'Language' },
  languageHint: {
    hi: 'ऐप की भाषा बदलें। पूरे ऐप में लागू होगी।',
    en: 'Changes the language for the whole app.',
  },
  signedInAs: { hi: 'लॉग इन है', en: 'Signed in as' },

  // ---- profile & roles ----
  profile: { hi: 'प्रोफ़ाइल', en: 'Profile' },
  myProfile: { hi: 'मेरी प्रोफ़ाइल', en: 'My profile' },
  displayName: { hi: 'नाम', en: 'Name' },
  displayNameHint: {
    hi: 'यह नाम ऐप में दिखेगा।',
    en: 'This is the name shown in the app.',
  },
  phone: { hi: 'मोबाइल नंबर', en: 'Phone' },
  role: { hi: 'भूमिका', en: 'Role' },
  roleOwner: { hi: 'मालिक', en: 'Owner' },
  roleWorker: { hi: 'मज़दूर', en: 'Worker' },
  roleOwnerHint: {
    hi: 'मालिक दर्ज किया हुआ दूध, खर्च और देखभाल बदल या हटा सकता है।',
    en: 'An owner can edit and delete milk, expenses and care records.',
  },
  roleSuperOwnerHint: {
    hi: 'सुपर मालिक सब कुछ कर सकता है — लोग जोड़ना, भूमिका बदलना और पशु हटाना भी।',
    en: 'A super owner can do everything, including managing people and deleting animals.',
  },
  roleWorkerHint: {
    hi: 'मज़दूर रोज़ का दूध और खर्च दर्ज कर सकता है, पर पुराना हिसाब बदल नहीं सकता।',
    en: 'A worker records daily milk and expenses, but cannot change past records.',
  },
  profileSaved: { hi: 'प्रोफ़ाइल सेव हो गई', en: 'Profile saved' },
  saveFailed: {
    hi: 'सेव नहीं हो सका। दोबारा कोशिश करें।',
    en: 'Could not save. Please try again.',
  },
  users: { hi: 'लोग', en: 'People' },
  onlyOwnerUsers: {
    hi: 'सिर्फ़ मालिक लोगों को जोड़ या बदल सकता है।',
    en: 'Only the owner can add or change people.',
  },
  noUsersYet: { hi: 'अभी कोई और नहीं', en: 'Nobody else yet' },
  addUserHint: {
    hi: 'नया व्यक्ति जोड़ें — उसे ऊपर “+ नया व्यक्ति” से जोड़ सकते हैं।',
    en: 'Add someone with the “+ Add person” button above.',
  },
  you: { hi: 'आप', en: 'you' },
  changeRole: { hi: 'भूमिका बदलें', en: 'Change role' },
  makeOwner: { hi: 'मालिक बनाएँ', en: 'Make owner' },
  makeWorker: { hi: 'मज़दूर बनाएँ', en: 'Make worker' },
  roleChanged: { hi: 'भूमिका बदल गई', en: 'Role changed' },

  // ---- people management (owner) ----
  addPerson: { hi: 'नया व्यक्ति', en: 'Add person' },
  personAdded: { hi: 'व्यक्ति जुड़ गया', en: 'Person added' },
  personRemoved: { hi: 'व्यक्ति हट गया', en: 'Person removed' },
  emailLoginHint: {
    hi: 'इसी ईमेल और पासवर्ड से वह ऐप में लॉग इन करेगा।',
    en: 'They will sign in to the app with this email and password.',
  },
  // Plain-language login words for village users: a short name, not an email.
  username: { hi: 'लॉग इन नाम', en: 'Login name' },
  usernameHint: {
    hi: 'छोटा नाम लिखें, जैसे ramesh। ईमेल की ज़रूरत नहीं।',
    en: 'A short name like ramesh. No email needed.',
  },
  usernamePlaceholder: { hi: 'ramesh', en: 'ramesh' },
  namePlaceholder: { hi: 'जैसे: रमेश', en: 'e.g. Ramesh' },
  passwordPlaceholder: { hi: 'कम से कम 6 अक्षर', en: 'at least 6 characters' },
  loginIdentifier: { hi: 'लॉग इन नाम', en: 'Login name' },
  loginIdentifierHint: {
    hi: 'जो नाम मालिक ने दिया है वही लिखें।',
    en: 'Type the name the owner gave you.',
  },
  passwordHint: {
    hi: 'कम से कम 6 अक्षर। इसे उन्हें बता दें।',
    en: 'At least 6 characters. Tell them this password.',
  },
  errEmailInUse: {
    hi: 'यह नाम पहले से किसी का है। दूसरा नाम चुनें।',
    en: 'That name is already taken. Pick another.',
  },
  errWeakPassword: {
    hi: 'पासवर्ड कम से कम 6 अक्षर का हो।',
    en: 'Password must be at least 6 characters.',
  },
  errBadEmail: {
    hi: 'नाम ठीक नहीं है। सिर्फ़ अक्षर और अंक लिखें, कम से कम 3।',
    en: 'That name is not valid. Use letters and numbers, at least 3.',
  },
  confirmRoleChange: {
    hi: '{name} की भूमिका बदलकर “{role}” करनी है?',
    en: "Change {name}'s role to \"{role}\"?",
  },
  confirmRemovePerson: {
    hi: '{name} को फार्म से हटाना है? उसका दर्ज किया हुआ सारा हिसाब सुरक्षित रहेगा, बस वह और लॉग इन नहीं कर पाएगा।',
    en: "Remove {name} from the farm? All their records stay safe, they simply can no longer sign in.",
  },
  removePerson: { hi: 'इस व्यक्ति को हटाएँ', en: 'Remove this person' },
  ownerCanDoAll: {
    hi: 'मालिक हर चीज़ जोड़, बदल और हटा सकता है — पशु, दूध, खर्च, देखभाल और लोग। मज़दूर दर्ज कर सकते हैं, मिटा नहीं सकते।',
    en: 'The owner can add, edit and delete everything — animals, milk, expenses, care and people. Workers can record but not delete.',
  },
  claimOwner: { hi: 'मुझे मालिक बनाएँ', en: 'Make me the owner' },
  claimOwnerHint: {
    hi: 'फार्म में अभी कोई मालिक नहीं है। अगर आप मालिक हैं तो यह दबाएँ। यह सिर्फ़ तभी काम करेगा जब और कोई मालिक न हो।',
    en: 'This farm has no owner yet. Tap this if you are the owner. It only works while no owner exists.',
  },
  claimedOwner: { hi: 'अब आप मालिक हैं', en: 'You are now the owner' },
  claimOwnerFailed: {
    hi: 'मालिक नहीं बन सका। दोबारा कोशिश करें या मदद लें।',
    en: 'Could not claim ownership. Try again or get help.',
  },
  removeLoginNote: {
    hi: 'हटाने पर उसका हिसाब सुरक्षित रहता है।',
    en: 'Their records are kept after removal.',
  },
}

/** Translate a key. Returns the key itself if missing, so gaps are visible. */
export function makeT(lang) {
  return function t(key, vars) {
    const entry = strings[key]
    if (!entry) return key
    let out = entry[lang] ?? entry.hi ?? key
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        out = out.replaceAll(`{${k}}`, String(v))
      }
    }
    return out
  }
}
