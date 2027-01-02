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
  loading: { hi: 'लोड हो रहा है…', en: 'Loading…' },
  save: { hi: 'सेव करें', en: 'Save' },
  saving: { hi: 'सेव हो रहा है…', en: 'Saving…' },
  cancel: { hi: 'रद्द करें', en: 'Cancel' },
  delete: { hi: 'हटाएँ', en: 'Delete' },
  back: { hi: 'वापस', en: 'Back' },
  close: { hi: 'बंद करें', en: 'Close' },
  today: { hi: 'आज', en: 'Today' },
  date: { hi: 'तारीख', en: 'Date' },
  note: { hi: 'टिप्पणी', en: 'Note' },
  optional: { hi: 'वैकल्पिक', en: 'optional' },
  all: { hi: 'सभी', en: 'All' },
  none: { hi: 'कोई नहीं', en: 'None' },
  noExpensesYet: { hi: 'इस महीने कोई खर्च दर्ज नहीं', en: 'No expenses recorded this month' },
  noIncomeYet: { hi: 'इस महीने कोई आमदनी दर्ज नहीं', en: 'No income recorded this month' },
  noData: { hi: 'अभी कोई जानकारी नहीं', en: 'Nothing recorded yet' },
  offlineBanner: {
    hi: 'इंटरनेट नहीं है — जानकारी फ़ोन में सेव हो रही है, बाद में अपने आप भेज दी जाएगी।',
    en: 'No internet — saving on this phone, will sync automatically later.',
  },

  // ---- nav ----
  quickNav: { hi: 'जल्दी जाएँ', en: 'Quick links' },
  navHome: { hi: 'होम', en: 'Home' },
  navMilk: { hi: 'दूध', en: 'Milk' },
  navAnimals: { hi: 'पशु', en: 'Animals' },
  navMoney: { hi: 'हिसाब', en: 'Money' },
  navReports: { hi: 'रिपोर्ट', en: 'Reports' },

  // ---- login ----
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
    hi: 'लॉग इन मालिक बनाता है। मालिक से अपना नंबर और पासवर्ड ले लें।',
    en: 'The farm owner creates logins. Ask the owner for your number and password.',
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
  quickAddMilk: { hi: 'दूध दर्ज करें', en: 'Add milk' },
  quickAddExpense: { hi: 'खर्च दर्ज करें', en: 'Add expense' },
  quickAddAnimal: { hi: 'नया पशु', en: 'New animal' },
  quickAddIncome: { hi: 'आमदनी दर्ज करें', en: 'Add income' },
  litresShort: { hi: 'ली', en: 'L' },

  // ---- dashboard: milk trend carousel (week / month / year) ----
  last7Days: { hi: 'पिछले 7 दिन', en: 'Last 7 days' },
  noMilkThisWeek: {
    hi: 'इस हफ़्ते कोई दूध दर्ज नहीं हुआ।',
    en: 'No milk recorded this week.',
  },
  noMilkThisMonth: {
    hi: 'इस महीने कोई दूध दर्ज नहीं हुआ।',
    en: 'No milk recorded this month.',
  },
  trendUp: { hi: 'पिछले हफ़्ते से ज़्यादा', en: 'Up on last week' },
  trendDown: { hi: 'पिछले हफ़्ते से कम', en: 'Down on last week' },
  trendFlat: { hi: 'पिछले हफ़्ते जितना', en: 'Same as last week' },
  trendFirstWeek: { hi: 'पहला हफ़्ता', en: 'First week' },
  trendMonthUp: { hi: 'पिछले महीने से ज़्यादा', en: 'Up on last month' },
  trendMonthDown: { hi: 'पिछले महीने से कम', en: 'Down on last month' },
  trendMonthFlat: { hi: 'पिछले महीने जितना', en: 'Same as last month' },
  trendMonthFirst: { hi: 'पहला महीना', en: 'First month' },
  weekTotal: { hi: 'इस हफ़्ते', en: 'This week' },
  // The milk card is a three-slide carousel; these label its slides.
  milkTrend: { hi: 'दूध का रुझान', en: 'Milk trend' },
  noMilkThisYear: {
    hi: 'इस साल कोई दूध दर्ज नहीं हुआ।',
    en: 'No milk recorded this year.',
  },
  yearTotal: { hi: 'इस साल', en: 'This year' },
  // Short weekday letters for the chart axis. Devanagari initials are used
  // rather than transliterations, so they match the language of the screen.
  wdSun: { hi: 'रवि', en: 'Sun' },
  wdMon: { hi: 'सोम', en: 'Mon' },
  wdTue: { hi: 'मंगल', en: 'Tue' },
  wdWed: { hi: 'बुध', en: 'Wed' },
  wdThu: { hi: 'गुरु', en: 'Thu' },
  wdFri: { hi: 'शुक्र', en: 'Fri' },
  wdSat: { hi: 'शनि', en: 'Sat' },
  // ---- dashboard: hero + supporting labels ----
  allTimeProfit: { hi: 'अब तक का मुनाफ़ा', en: 'Profit so far' },
  allTimeLoss: { hi: 'अब तक का घाटा', en: 'Loss so far' },
  marginLabel: { hi: 'मुनाफ़े का हिस्सा', en: 'Margin' },
  perDay: { hi: 'रोज़', en: 'per day' },

  // ---- animals ----
  animals: { hi: 'पशु', en: 'Animals' },
  addAnimal: { hi: 'नया पशु', en: 'New animal' },
  tagNo: { hi: 'टैग नंबर', en: 'Tag number' },
  animalName: { hi: 'नाम', en: 'Name' },
  animalType: { hi: 'प्रकार', en: 'Type' },
  gender: { hi: 'लिंग', en: 'Gender' },
  male: { hi: 'नर', en: 'Male' },
  female: { hi: 'मादा', en: 'Female' },
  breed: { hi: 'नस्ल', en: 'Breed' },
  dob: { hi: 'जन्म तारीख', en: 'Date of birth' },
  age: { hi: 'उम्र', en: 'Age' },
  cow: { hi: 'गाय', en: 'Cow' },
  buffalo: { hi: 'भैंस', en: 'Buffalo' },
  calf: { hi: 'बछड़ा/बछड़ी', en: 'Calf' },
  bull: { hi: 'साँड़', en: 'Bull' },
  breedAndParent: { hi: 'नस्ल और माँ', en: 'Breed & parent' },
  parent: { hi: 'माँ / माता-पिता', en: 'Parent' },
  parentHint: {
    hi: 'अगर यह किसी पशु का बच्चा है तो उसे चुनें। न हो तो “कोई नहीं” रहने दें।',
    en: 'Pick the mother if this animal was born here. Leave "None" otherwise.',
  },
  noParent: { hi: 'कोई नहीं', en: 'None' },

  // ---- purchase info (informational, never counted in profit) ----
  groupAnimal: { hi: 'पशु की जानकारी', en: 'Animal' },
  groupMilk: { hi: 'दूध और प्रजनन', en: 'Milk & breeding' },
  acquiredHow: { hi: 'पशु कैसे आया', en: 'How acquired' },
  acquiredBought: { hi: 'खरीदा', en: 'Bought' },
  acquiredBorn: { hi: 'यहाँ पैदा हुआ', en: 'Born here' },
  countsInProfit: { hi: 'मुनाफ़े में जुड़ेगा', en: 'counted in profit' },
  editAnimal: { hi: 'पशु बदलें', en: 'Edit animal' },
  editDetails: { hi: 'जानकारी बदलें', en: 'Edit details' },
  purchaseCost: { hi: 'पशु खरीद', en: 'Animal purchases' },
  totalPurchaseCost: { hi: 'कुल खरीद लागत', en: 'Total purchase cost' },
  purchaseInfo: { hi: 'खरीद की जानकारी', en: 'Purchase details' },
  calvingDetails: { hi: 'बच्चे की जानकारी', en: 'Calving details' },
  moreInfo: { hi: 'और जानकारी', en: 'More details' },
  purchasePrice: { hi: 'खरीद की कीमत (₹)', en: 'Purchase price (₹)' },
  purchaseDate: { hi: 'खरीद की तारीख', en: 'Purchase date' },

  // ---- destructive actions, stated plainly ----
  deleteAnimal: { hi: 'यह पशु हमेशा के लिए हटाएँ', en: 'Delete this animal permanently' },
  deleteAnimalNote: {
    hi: 'हटाने पर इस पशु का पूरा रिकॉर्ड (दूध, खर्च) भी हट जाएगा। इसकी जगह “बेच दिया” या “मर गया” चुनना बेहतर है — तब हिसाब सुरक्षित रहता है।',
    en: 'This also deletes its milk and expense records. Choosing "Sold" or "Died" instead keeps the history intact.',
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
  milkState: { hi: 'दूध', en: 'Milk' },
  breedingState: { hi: 'गर्भ', en: 'Breeding' },
  lactating: { hi: 'दूध दे रही है', en: 'Lactating' },
  notLactating: { hi: 'दूध नहीं दे रही', en: 'Not lactating' },
  pregnant: { hi: 'गर्भवती', en: 'Pregnant' },
  notPregnant: { hi: 'गर्भवती नहीं', en: 'Not pregnant' },
  yes: { hi: 'हाँ', en: 'Yes' },
  no: { hi: 'नहीं', en: 'No' },
  pregnantSince: { hi: 'गर्भ ठहरने की तारीख', en: 'Pregnancy date' },
  predictedCalving: { hi: 'अनुमानित बच्चा तारीख', en: 'Predicted delivery' },
  daysToCalving: { hi: 'दिन बाकी', en: 'days to go' },
  lastCalving: { hi: 'पिछला बच्चा', en: 'Last calving' },
  lactationNo: { hi: 'कौन-सा बच्चा (लैक्टेशन)', en: 'Lactation number' },
  // ---- AI, heat & deworming (breeding / health record) ----
  aiDate: { hi: 'AI तारीख', en: 'AI date' },
  aiCount: { hi: 'कितनी बार', en: 'Attempts' },
  aiBull: { hi: 'बीज / साँड़', en: 'Bull / semen' },
  aiBullPlaceholder: { hi: 'जैसे HF, मुर्रा', en: 'e.g. HF, Murrah' },
  lastHeat: { hi: 'पिछली गर्मी', en: 'Last heat' },
  nextHeat: { hi: 'अगली गर्मी', en: 'Next heat' },
  dewormedOn: { hi: 'डीवॉर्मिंग तारीख', en: 'Dewormed on' },
  nextDeworm: { hi: 'अगली डीवॉर्मिंग', en: 'Next deworming' },
  // ---- photo ----
  addPhoto: { hi: 'फ़ोटो जोड़ें', en: 'Add photo' },
  changePhoto: { hi: 'फ़ोटो बदलें', en: 'Change photo' },
  removePhoto: { hi: 'फ़ोटो हटाएँ', en: 'Remove photo' },
  dueForDryOff: { hi: 'दूध बंद करने का समय', en: 'Due for dry-off' },
  closeToCalving: { hi: 'बच्चा नज़दीक', en: 'Calving soon' },
  statusNote: { hi: 'स्थिति की जानकारी', en: 'Status note' },
  breedHint: {
    hi: 'जैसे: HF, जर्सी, मुर्रा, साहीवाल, गिर',
    en: 'e.g. HF, Jersey, Murrah, Sahiwal, Gir',
  },
  ageYearsMonths: { hi: '{y} साल {m} महीने', en: '{y}y {m}m' },
  costOfKeeping: { hi: 'इस पशु पर खर्च', en: 'Cost of keeping' },
  lifetimeMilk: { hi: 'कुल दूध', en: 'Total milk' },
  activeAnimals: { hi: 'सक्रिय पशु', en: 'Active animals' },
  filterLabel: { hi: 'छाँटें', en: 'Filter' },
  filterClear: { hi: 'छाँट हटाएँ', en: 'Clear filters' },
  filterAttention: { hi: 'ध्यान चाहिए', en: 'Needs care' },
  filterInactive: { hi: 'बेचे / मरे', en: 'Sold / Died' },
  searchBy: { hi: 'किससे खोजें', en: 'Find by' },
  searchByType: { hi: 'प्रकार', en: 'Type' },
  searchByGender: { hi: 'लिंग', en: 'Gender' },
  searchByName: { hi: 'नाम', en: 'Name' },
  searchByTag: { hi: 'टैग', en: 'Tag' },

  // ---- milk ----
  milk: { hi: 'दूध', en: 'Milk' },
  milkEntry: { hi: 'दूध दर्ज करें', en: 'Milk entry' },
  session: { hi: 'समय', en: 'Session' },
  litres: { hi: 'लीटर', en: 'Litres' },
  fat: { hi: 'फैट', en: 'Fat' },
  snf: { hi: 'एसएनएफ', en: 'SNF' },
  rate: { hi: 'भाव (₹/ली)', en: 'Rate (₹/L)' },
  amount: { hi: 'रकम', en: 'Amount' },
  soldTo: { hi: 'किसे बेचा', en: 'Sold to' },
  bulkShort: { hi: 'कुल', en: 'Total' },
  perAnimalShort: { hi: 'अलग', en: 'Separate' },
  bulkTank: { hi: 'पूरा दूध (एक साथ)', en: 'Whole tank (all together)' },
  perAnimal: { hi: 'हर पशु अलग', en: 'Per animal' },
  entryMode: { hi: 'कैसे दर्ज करें', en: 'How to record' },
  sold: { hi: 'बेचा', en: 'Sold' },
  milkSaved: { hi: 'दूध सेव हो गया', en: 'Milk saved' },
  selectAnimal: { hi: 'पशु चुनें', en: 'Select animal' },
  milkRecords: { hi: 'दूध का पूरा रिकॉर्ड', en: 'All milk records' },
  oldRecords: { hi: 'पुराना रिकॉर्ड', en: 'Old records' },
  milkSeparate: { hi: 'दूध अलग-अलग', en: 'Separate milk' },
  noEntryYet: { hi: 'कोई एंट्री नहीं', en: 'No entries yet' },
  animal: { hi: 'पशु', en: 'Animal' },
  // date range control
  presetToday: { hi: 'आज', en: 'Today' },
  presetYesterday: { hi: 'कल', en: 'Yesterday' },
  presetLast7: { hi: 'पिछले 7 दिन', en: 'Last 7 days' },
  presetLast30: { hi: 'पिछले 30 दिन', en: 'Last 30 days' },
  presetThisWeek: { hi: 'इस हफ़्ते', en: 'This week' },
  presetThisMonth: { hi: 'इस महीने', en: 'This month' },
  presetLastMonth: { hi: 'पिछले महीने', en: 'Last month' },
  presetThisYear: { hi: 'इस साल', en: 'This year' },
  presetLastYear: { hi: 'पिछले साल', en: 'Last year' },
  presetAllTime: { hi: 'अब तक', en: 'All time' },
  customRange: { hi: 'अपनी तारीखें चुनें', en: 'Custom range' },
  from: { hi: 'से', en: 'From' },
  to: { hi: 'तक', en: 'To' },
  done: { hi: 'ठीक है', en: 'Done' },
  deleting: { hi: 'हट रहा है…', en: 'Deleting…' },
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
  expenseRecords: { hi: 'खर्च का पूरा रिकॉर्ड', en: 'All expense records' },
  incomeRecords: { hi: 'आमदनी का पूरा रिकॉर्ड', en: 'All income records' },
  allCategories: { hi: 'सभी श्रेणियाँ', en: 'All categories' },
  allSources: { hi: 'सभी स्रोत', en: 'All sources' },
  searchExpensePlaceholder: {
    hi: 'श्रेणी, रकम या टिप्पणी लिखें',
    en: 'Category, amount or note',
  },
  searchIncomePlaceholder: {
    hi: 'स्रोत, रकम या टिप्पणी लिखें',
    en: 'Source, amount or note',
  },
  totalAmount: { hi: 'कुल रकम', en: 'Total amount' },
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
  fromMilkRecords: { hi: 'दूध के रिकॉर्ड से', en: 'from milk records' },
  srcMilk: { hi: 'दूध की बिक्री', en: 'Milk sale' },
  srcAnimalSale: { hi: 'पशु बेचा', en: 'Animal sale' },
  srcOther: { hi: 'अन्य', en: 'Other' },

  // ---- reports ----
  reports: { hi: 'रिपोर्ट', en: 'Reports' },
  totalIncome: { hi: 'कुल आमदनी', en: 'Total income' },
  totalExpense: { hi: 'कुल खर्च', en: 'Total expense' },
  thisMonth: { hi: 'इस महीने', en: 'This month' },
  lastMonth: { hi: 'पिछले महीने', en: 'Last month' },
  thisYear: { hi: 'इस साल', en: 'This year' },
  lastYear: { hi: 'पिछले साल', en: 'Last year' },
  filterByAnimal: { hi: 'किस पशु का हिसाब', en: 'Whose numbers' },
  tabSummary: { hi: 'कुल मुनाफ़ा', en: 'Profit' },
  tabAnimals: { hi: 'पशु के हिसाब', en: 'By animal' },
  tabMilk: { hi: 'दूध', en: 'Milk' },
  milkIncome: { hi: 'दूध की आमदनी', en: 'Milk income' },
  countedAnimals: { hi: 'कुल पशु', en: 'Animals' },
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
  expensesByCategory: { hi: 'श्रेणी के हिसाब से खर्च', en: 'Expenses by category' },
  perAnimalProfit: { hi: 'पशु के हिसाब से फायदा', en: 'Profit per animal' },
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

  // ---- detailed reports ----
  tabTrend: { hi: 'रुझान', en: 'Trends' },
  tabMoney: { hi: 'पैसा', en: 'Money' },
  netProfit: { hi: 'शुद्ध मुनाफ़ा', en: 'Net profit' },
  sameAsPrevious: { hi: 'पिछली अवधि जितना', en: 'Same as previous period' },
  noPreviousData: { hi: 'पिछली अवधि का डेटा नहीं', en: 'No data for previous period' },
  bestYear: { hi: 'सबसे अच्छा साल', en: 'Best year' },
  lowestYear: { hi: 'सबसे कमज़ोर साल', en: 'Weakest year' },
  profitPerLitre: { hi: 'हर लीटर पर फायदा', en: 'Profit per litre' },
  profitPerAnimalAvg: { hi: 'औसत पशु पर फायदा', en: 'Profit per animal' },
  costPerAnimalAvg: { hi: 'औसत पशु पर खर्च', en: 'Cost per animal' },
  costPerLitre: { hi: 'हर लीटर पर खर्च', en: 'Cost per litre' },
  averageDailyMilk: { hi: 'औसत रोज़ का दूध', en: 'Average milk per day' },
  averageDailyProfit: { hi: 'औसत रोज़ का मुनाफ़ा', en: 'Average profit per day' },
  peakDay: { hi: 'सबसे ज़्यादा दूध का दिन', en: 'Best milk day' },
  bestMonth: { hi: 'सबसे अच्छा महीना', en: 'Best month' },
  lowestMonth: { hi: 'सबसे कमज़ोर महीना', en: 'Weakest month' },
  daysCovered: { hi: 'कुल दिन', en: 'Days covered' },
  daysWithMilk: { hi: 'दूध वाले दिन', en: 'Days with milk' },
  averageFat: { hi: 'औसत फैट', en: 'Average fat' },
  averageSnf: { hi: 'औसत एसएनएफ', en: 'Average SNF' },
  milkByMonth: { hi: 'महीने के हिसाब से दूध', en: 'Milk by month' },
  milkByYear: { hi: 'साल के हिसाब से दूध', en: 'Milk by year' },
  yearCol: { hi: 'साल', en: 'Year' },
  profitByMonth: { hi: 'महीने के हिसाब से मुनाफ़ा', en: 'Profit by month' },
  profitByYear: { hi: 'साल के हिसाब से मुनाफ़ा', en: 'Profit by year' },
  moneyByMonth: { hi: 'महीने के हिसाब से आमदनी और खर्च', en: 'Income and expense by month' },
  moneyByYear: { hi: 'साल के हिसाब से आमदनी और खर्च', en: 'Income and expense by year' },
  incomeBySource: { hi: 'आमदनी के स्रोत', en: 'Income by source' },
  expenseSplit: { hi: 'साझा और पशु-वार खर्च', en: 'Shared vs animal expenses' },
  sharedExpenses: { hi: 'साझा खर्च', en: 'Shared expenses' },
  animalExpenses: { hi: 'एक पशु का खर्च', en: 'Animal-specific expenses' },
  milkSaleIncome: { hi: 'दूध की बिक्री', en: 'Milk sales' },
  monthCol: { hi: 'महीना', en: 'Month' },
  incomeCol: { hi: 'आमदनी', en: 'Income' },
  expenseCol: { hi: 'खर्च', en: 'Expense' },
  profitCol: { hi: 'मुनाफ़ा', en: 'Profit' },
  litresCol: { hi: 'दूध', en: 'Milk' },
  avgRateCol: { hi: 'औसत भाव', en: 'Avg rate' },
  topBuyers: { hi: 'सबसे ज़्यादा दूध किसे बेचा', en: 'Top milk buyers' },
  noBuyer: { hi: 'खरीदार नहीं लिखा', en: 'No buyer recorded' },
  topExpenses: { hi: 'सबसे बड़े खर्च', en: 'Biggest expenses' },
  noDataForPeriod: {
    hi: 'इस अवधि का कोई रिकॉर्ड नहीं',
    en: 'No records in this period',
  },
  typeBreakdown: { hi: 'गाय और भैंस', en: 'Cows vs buffaloes' },
  soldAnimals: { hi: 'बेचे गए', en: 'Sold' },
  diedAnimals: { hi: 'मरे', en: 'Died' },
  avgYieldPerLactating: {
    hi: 'दूध देने वाले पशु पर औसत दूध',
    en: 'Average milk per lactating animal',
  },
  milkByAnimal: { hi: 'हर पशु का दूध', en: 'Milk per animal' },
  noAnimalsWithMilk: { hi: 'इस अवधि में किसी पशु का दूध नहीं', en: 'No milk per animal in this period' },
  sortedByProfit: { hi: 'मुनाफ़े के क्रम में', en: 'Sorted by profit' },
  // Page names inside a Reports tab (the tab has more than one screenful, so
  // its cards are split across pages instead of scrolling).
  pageOverview: { hi: 'सारांश', en: 'Overview' },
  pageMilk: { hi: 'दूध', en: 'Milk' },
  pageMoney: { hi: 'पैसा', en: 'Money' },
  pageTable: { hi: 'तालिका', en: 'Table' },
  pageAnimals: { hi: 'पशु', en: 'Animals' },
  pageExpenses: { hi: 'खर्च', en: 'Expenses' },
  pageIncome: { hi: 'आमदनी', en: 'Income' },
  tabPages: { hi: '{tab} के पन्ने', en: '{tab} pages' },
  comparePrevious: { hi: 'पिछली अवधि से', en: 'vs previous period' },

  // ---- settings ----
  settings: { hi: 'सेटिंग', en: 'Settings' },
  settingsAccount: { hi: 'खाता', en: 'Account' },
  settingsProfile: { hi: 'मेरी प्रोफ़ाइल', en: 'My profile' },
  settingsPreferences: { hi: 'पसंद', en: 'Preferences' },
  settingsFarm: { hi: 'फ़ार्म', en: 'Farm' },
  settingsPeopleHint: {
    hi: 'लॉग इन और भूमिकाएँ',
    en: 'Logins and roles',
  },
  settingsSignOutHint: {
    hi: 'इस फ़ोन से लॉग आउट करें',
    en: 'Sign out on this phone',
  },
  settingsAbout: { hi: 'संस्करण', en: 'Version' },
  previous: { hi: 'पिछला', en: 'Previous' },
  next: { hi: 'अगला', en: 'Next' },
  page: { hi: 'पेज', en: 'Page' },
  language: { hi: 'भाषा', en: 'Language' },
  languageHint: {
    hi: 'ऐप की भाषा बदलें। पूरे ऐप में लागू होगी।',
    en: 'Changes the language for the whole app.',
  },

  // ---- profile & roles ----
  displayName: { hi: 'नाम', en: 'Name' },
  displayNameHint: {
    hi: 'यह नाम ऐप में दिखेगा।',
    en: 'This is the name shown in the app.',
  },
  phone: { hi: 'मोबाइल नंबर', en: 'Phone' },
  profileSaved: { hi: 'प्रोफ़ाइल सेव हो गई', en: 'Profile saved' },
  animalSaved: { hi: 'पशु सेव हो गया', en: 'Animal saved' },
  animalDeleted: { hi: 'पशु हटा दिया गया', en: 'Animal deleted' },
  moneySaved: { hi: 'हिसाब सेव हो गया', en: 'Entry saved' },
  moneyDeleted: { hi: 'हिसाब हटा दिया गया', en: 'Entry deleted' },
  milkUpdated: { hi: 'दूध का रिकॉर्ड सेव हो गया', en: 'Milk record saved' },
  milkDeleted: { hi: 'दूध का रिकॉर्ड हटा दिया गया', en: 'Milk record deleted' },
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
  you: { hi: 'आप', en: 'you' },

  // ---- people management (owner) ----
  addPerson: { hi: 'नया व्यक्ति', en: 'Add person' },
  personAdded: { hi: 'व्यक्ति जुड़ गया', en: 'Person added' },
  personRemoved: { hi: 'व्यक्ति हट गया', en: 'Person removed' },
  // Plain-language login words for village users: a short name, not an email.
  mobileNumber: { hi: 'मोबाइल नंबर', en: 'Mobile number' },
  mobileNumberHint: {
    hi: 'इसी नंबर और पासवर्ड से वह लॉग इन करेगा। ईमेल की जरूरत नहीं।',
    en: 'They will sign in with this number and password. No email needed.',
  },
  mobilePlaceholder: { hi: '98765 43210', en: '98765 43210' },
  namePlaceholder: { hi: 'जैसे: रमेश', en: 'e.g. Ramesh' },
  passwordPlaceholder: { hi: 'कम से कम 6 अक्षर', en: 'at least 6 characters' },
  loginIdentifierHint: {
    hi: 'जो नंबर मालिक ने दिया है वही डालें।',
    en: 'Enter the number the owner gave you.',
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
  errProfileBlocked: {
    hi: 'लॉग इन बन गया पर उसकी प्रोफ़ाइल सेव नहीं हो सकी। मालिक से कहें कि Firestore के नियम (rules) अपडेट करें।',
    en: 'The login was created but its profile could not be saved. Ask the owner to update the Firestore rules.',
  },
  errBadEmail: {
    hi: 'नाम ठीक नहीं है। सिर्फ़ अक्षर और अंक लिखें, कम से कम 3।',
    en: 'That name is not valid. Use letters and numbers, at least 3.',
  },
  confirmRemovePerson: {
    hi: '{name} को फार्म से हटाना है? उसका दर्ज किया हुआ सारा हिसाब सुरक्षित रहेगा, बस वह और लॉग इन नहीं कर पाएगा।',
    en: "Remove {name} from the farm? All their records stay safe, they simply can no longer sign in.",
  },
  removePerson: { hi: 'इस व्यक्ति को हटाएँ', en: 'Remove this person' },
  ownerCanDoAll: {
    hi: 'मालिक हर चीज़ जोड़, बदल और हटा सकता है — पशु, दूध, खर्च और लोग। मज़दूर दर्ज कर सकते हैं, मिटा नहीं सकते।',
    en: 'The owner can add, edit and delete everything — animals, milk, expenses and people. Workers can record but not delete.',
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
  // ---- multi-select filters ----
  selectedCount: { hi: '{n} चुने गए', en: '{n} selected' },
  clearSelection: { hi: 'सब हटाएँ', en: 'Clear' },

  // ---- milk records: delete old records + profit from milk ----
  milkProfit: { hi: 'दूध का मुनाफ़ा', en: 'Profit from milk' },
  profitFromMilk: { hi: 'सिर्फ़ दूध से मुनाफ़ा', en: 'Profit from milk' },
  deleteOldMilk: { hi: 'पुराना दूध रिकॉर्ड हटाएँ', en: 'Delete old milk records' },
  deleteOldMilkNote: {
    hi: 'चुनी हुई तारीख से पहले के सभी दूध रिकॉर्ड हट जाएँगे। खर्च और आमदनी वैसे ही रहेंगे। इसे वापस नहीं किया जा सकता।',
    en: 'All milk records dated before the chosen date will be deleted. Expenses and income stay as they are. This cannot be undone.',
  },
  deleteMilkBeforeDate: { hi: 'इस तारीख से पहले', en: 'Before this date' },
  deleteOldMilkCount: {
    hi: '{n} रिकॉर्ड {date} से पहले के हैं — ये हट जाएँगे।',
    en: '{n} records are dated before {date} — these will be deleted.',
  },
  deleteOldMilkNone: {
    hi: '{date} से पहले कोई दूध रिकॉर्ड नहीं है।',
    en: 'There are no milk records before {date}.',
  },
  milkDeletedBefore: {
    hi: '{date} से पहले के {n} दूध रिकॉर्ड हटा दिए गए।',
    en: 'Deleted {n} milk records dated before {date}.',
  },
  milkDeletePartial: {
    hi: '{n} रिकॉर्ड हटे, {failed} नहीं हट सके। फिर से कोशिश करें।',
    en: '{n} records deleted, {failed} could not be deleted. Try again.',
  },

  // ---- in-app update (Android) ----
  updateApp: { hi: 'ऐप अपडेट करें', en: 'Update app' },
  updateAppHint: {
    hi: 'नया संस्करण हो तो यहीं से इंस्टॉल करें।',
    en: 'Install the latest version from here.',
  },
  updateChecking: { hi: 'नया संस्करण देख रहे हैं…', en: 'Checking for a new version…' },
  updateLatest: {
    hi: 'आपके फ़ोन में नया संस्करण पहले से है।',
    en: 'You already have the latest version.',
  },
  updateAvailableHint: {
    hi: 'अपडेट करने के लिए नीचे दबाएँ। फिर फ़ोन की स्क्रीन पर "इंस्टॉल" दबाएँ।',
    en: 'Tap Update now. Then tap "Install" on the phone\'s screen.',
  },
  updateNewVersion: { hi: 'नया संस्करण', en: 'New version' },
  updateInstalled: { hi: 'अभी इंस्टॉल:', en: 'Installed:' },
  updateNow: { hi: 'अभी अपडेट करें', en: 'Update now' },
  updateDownloading: { hi: 'ऐप डाउनलोड हो रहा है…', en: 'Downloading the update…' },
  updateDownloadingPct: {
    hi: 'ऐप डाउनलोड हो रहा है… {pct}%',
    en: 'Downloading the update… {pct}%',
  },
  updateDownloadHint: {
    hi: 'इंटरनेट चालू रखें। डाउनलोड पूरा होते ही इंस्टॉलर खुल जाएगा।',
    en: 'Keep the internet on. The installer opens when the download finishes.',
  },
  updateOpening: { hi: 'इंस्टॉलर खुल रहा है…', en: 'Opening the installer…' },
  updateOpeningHint: {
    hi: 'फ़ोन की स्क्रीन पर "इंस्टॉल" दबाएँ। ऐप का डेटा सुरक्षित रहेगा।',
    en: 'Tap "Install" on the phone\'s screen. Your data stays safe.',
  },
  updatePermission: {
    hi: 'फ़ोन में इस ऐप को अपडेट इंस्टॉल करने की अनुमति चाहिए। सेटिंग खोलें, "इस स्रोत से अनुमति दें" चालू करें, फिर वापस आएँ।',
    en: 'Android needs permission for this app to install updates. Open settings, turn on "Allow from this source", then come back.',
  },
  updateOpenSettings: { hi: 'सेटिंग खोलें', en: 'Open settings' },
  updatePermissionHint: {
    hi: 'अनुमति चालू करके वापस आएँ — डाउनलोड अपने आप शुरू हो जाएगा।',
    en: 'Turn the permission on and come back — the download starts by itself.',
  },
  updateOffline: {
    hi: 'इंटरनेट नहीं है। कनेक्शन जाँचकर दोबारा कोशिश करें।',
    en: 'No internet. Check the connection and try again.',
  },
  updateError: {
    hi: 'अपडेट नहीं देखा जा सका। दोबारा कोशिश करें।',
    en: 'Could not check for updates. Please try again.',
  },
  updateFailed: {
    hi: 'अपडेट डाउनलोड नहीं हो सका। दोबारा कोशिश करें।',
    en: 'The update could not be downloaded. Please try again.',
  },
  updateRetry: { hi: 'दोबारा कोशिश करें', en: 'Try again' },
  updateOnlyAndroid: {
    hi: 'अपडेट सिर्फ़ Android ऐप में मिलता है।',
    en: 'Updates are available in the Android app only.',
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
