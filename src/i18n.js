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
  loginError: { hi: 'ईमेल या पासवर्ड ग़लत है', en: 'Wrong email or password' },
  loginHint: {
    hi: 'खाता एडमिन बनाता है। अपना ईमेल और पासवर्ड पूछ लें।',
    en: 'Accounts are created by the farm admin. Ask them for your login.',
  },
  demoMode: { hi: 'डेमो मोड', en: 'Demo mode' },
  demoModeHint: {
    hi: 'डेटा सिर्फ़ इस फ़ोन में सेव होगा। असली इस्तेमाल के लिए Firebase जोड़ें।',
    en: 'Data stays on this phone only. Add Firebase config for real use.',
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
