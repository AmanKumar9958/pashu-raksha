import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

export type Language = 'en' | 'hi';

const LANGUAGE_STORAGE_KEY = 'pashu_raksha_language';

const translations = {
  en: {
    // Common
    cancel: 'Cancel',
    close: 'Close',
    ok: 'OK',
    confirm: 'Confirm',
    save: 'Save',
    edit: 'Edit',
    error: 'Error',
    success: 'Success',
    loading: 'Loading...',
    english: 'English',
    hindi: 'हिन्दी (Hindi)',
    language: 'Language',
    selectLanguage: 'Select Language',
    darkMode: 'Dark Mode',
    logout: 'Logout',
    logoutConfirm: 'Are you sure you want to logout?',
    ngoLogoutConfirm: 'Are you sure you want to logout from Pashu Raksha?',
    notSpecified: 'Not specified',
    anonymous: 'Anonymous',
    na: 'N/A',

    // Status
    statusPending: 'PENDING',
    statusInProgress: 'IN PROGRESS',
    statusResolved: 'RESOLVED',
    statusTransferred: 'TRANSFERRED',

    // Tabs
    tabHome: 'Home',
    tabMyReports: 'My Reports',
    tabCases: 'Cases',
    tabProfile: 'Profile',

    // Login
    welcomeBack: 'Welcome Back',
    loginSubtitle: 'Please enter your details to sign in.',
    volunteer: 'Volunteer',
    ngo: 'NGO',
    google: 'Google',
    orContinueWith: 'Or continue with',
    emailAddress: 'Email Address',
    password: 'Password',
    forgotPassword: 'Forgot Password?',
    signIn: 'Sign In',
    enterEmailPassError: 'Please enter both email and password.',
    authInitializing: 'Authentication service is initializing. Please try again in a moment.',
    signInFailed: 'Sign In Failed',
    googleSignIn: 'Google Sign In',
    resetPasswordTitle: 'Reset Password',
    forgotPasswordHint: 'Please enter your email address above to receive password reset instructions, or contact support@pashuraksha.com.',

    // Details onboarding
    finalSteps: 'Final Steps',
    confirmRolePhone: 'Confirm your role and phone to continue.',
    citizen: 'Citizen',
    fullName: 'Full Name',
    phoneNumber: 'Phone Number',
    shelterAddress: 'Shelter/Office Address',
    gpsLocation: 'GPS Location',
    requiredForNgos: 'Required for NGOs',
    share: 'Share',
    confirmFinish: 'Confirm & Finish',
    incompleteDetails: 'Incomplete details',
    enterValidPhone: 'Please enter a valid 10-digit phone number.',
    ngoDetailsMissing: 'NGO Details Missing',
    ngoMustProvide: 'NGOs must provide address and GPS location.',
    welcomeToPashu: 'Welcome to Pashu Raksha!',
    permissionNeeded: 'Permission needed',
    allowLocationNgo: 'Please allow location access to set your NGO current location.',

    // Citizen Home
    welcomeBackComma: 'Welcome back,',
    emergencyHelp: 'Emergency Help',
    emergencySub: 'Spot an animal in distress? Report it immediately.',
    reportEmergency: 'REPORT EMERGENCY',
    myReportedCases: 'My Reported Cases',
    seeAll: 'See All',
    noReportsYet: 'No reports yet.',
    successStories: 'Success Stories',
    savedThisMonth: 'Saved this month',
    noSuccessStories: 'No success stories yet.',
    rescueResolved: 'Rescue Resolved',
    locationUnavailable: 'Location unavailable',

    // Citizen Cases
    haventReportedYet: "You haven't reported any cases yet.",
    locationDetails: 'Location details',

    // Citizen Profile
    citizenVolunteer: 'Citizen Volunteer',
    casesSolved: 'Cases Solved',
    reportsFiled: 'Reports Filed',
    account: 'ACCOUNT',
    myReports: 'My Reports',
    notifications: 'Notifications',
    logOut: 'Log Out',

    // Report Form
    reportIncident: 'Report Incident',
    takePhoto: 'Take Photo',
    gallery: 'Gallery',
    whatAnimal: 'What animal is it?',
    typeAnimalName: 'Type animal name...',
    conditionOfAnimal: 'Condition of the animal',
    selectCondition: 'Select condition...',
    describeCondition: 'Describe the condition...',
    additionalDetailsOptional: 'Any additional details? (optional)',
    animalLocation: 'Animal location',
    landmarkHint: 'Landmark, street, or area name',
    locationPlaceholder: 'e.g. Near City Mall, MG Road',
    gpsCaptured: 'GPS location captured',
    fetchingGps: 'Fetching GPS...',
    submitReport: 'Submit Report',
    missingInfo: 'Missing Info',
    provideAllInfo: 'Please provide an image, animal type, condition, and location.',
    reportSubmitted: 'Report submitted! NGO notified.',
    cameraPermissionMsg: 'Camera access is required to take a photo.',
    locationPermissionMsg: 'Allow location access to report cases nearby.',
    leaveReportTitle: "Wait... please don't leave me",
    leaveReportMsg: "I'm still waiting here for help. If you go back now, my rescue report won't be sent. Can you stay and finish it for me?",
    stayAndHelp: 'Stay & Help',
    leaveAnyway: 'Leave anyway',

    // NGO Home
    nearbyCases: 'Nearby Cases',
    nearbyCasesSub: 'Check for distress reports within your rescue zone.',
    checkNow: 'CHECK NOW',
    urgentReports: 'Urgent Reports',
    noUrgentCases: 'No urgent cases nearby. Great!',
    holdToRescueHint: 'Hold to rescue',
    rescue: 'Rescue',
    holdShort: 'Hold...',
    holdToAcceptRescue: 'Hold to Accept Rescue',
    keepHolding: 'Keep holding...',
    calculating: 'Calculating...',
    locationUnknown: 'Location unknown',
    locationNotSpecified: 'Location not specified',
    fetchingRealtime: 'Fetching real-time data from Pashu Raksha DB.',
    caseAcceptedMsg: 'Case has been pushed to your Ongoing flow!',
    viewOngoing: 'View Ongoing',
    tooSlow: 'Too slow',
    alreadyAccepted: 'Another NGO already accepted this case.',
    unableToAccept: 'Unable to accept this case at the moment.',
    postedOn: 'Posted On',
    reportedBy: 'Reported By',
    condition: 'Condition',
    additionalNotes: 'Additional Notes',
    caseLabel: 'Case',

    // NGO Cases
    ngoCaseCenter: 'NGO Case Center',
    active: 'Active',
    completed: 'Completed',
    noActiveCases: 'No active cases assigned.',
    noCompletedCases: 'No completed cases yet.',
    resolve: 'Resolve',
    transfer: 'Transfer',
    resolveCaseTitle: 'Resolve Case',
    resolveCaseMsg: 'Confirm that the animal has been rescued and treated?',
    caseMarkedResolved: 'Case marked as resolved!',
    failedResolve: 'Failed to resolve case',
    requestSent: 'Request Sent',
    transferSentMsg: 'Transfer request has been sent to the NGO. Status will change once they accept.',
    failedTransfer: 'Failed to send transfer request',
    acceptedOn: 'Accepted On',
    reporterContact: 'Reporter Contact',
    closeDetails: 'Close Details',
    selectNgoTransfer: 'Select NGO to Transfer',
    verified: 'Verified',

    // NGO Notifications
    transferRequestTitle: 'Case Transfer Request',
    wantsToTransfer: 'wants to transfer a case:',
    messageLabel: 'Message:',
    decline: 'Decline',
    accept: 'Accept',
    accepted: 'ACCEPTED',
    declined: 'DECLINED',
    noNotifications: 'No new notifications.',
    caseAcceptedTitle: 'Case Accepted',
    requestDeclinedTitle: 'Request Declined',
    caseAddedOngoing: 'The case has been added to your ongoing list.',
    transferDeclinedMsg: 'The transfer request was declined.',

    // NGO Profile
    verifiedPartner: 'Verified Rescue Partner',
    ngoRepresentative: 'NGO Representative',
    activeCases: 'Active Cases',
    transferred: 'Transferred',
    seeDetails: 'See Details',
    ngoDashboard: 'NGO DASHBOARD',
    teamCommunication: 'Team Communication',
    profileSettings: 'Profile Settings',
    safeLogOut: 'Safe Log Out',
    editFacilityDetails: 'Edit Facility Details',
    suitableFor: 'Suitable For',
    numberOfBeds: 'Number of Beds',
    totalAnimalCapacity: 'Total Animal Capacity',
    totalVolunteers: 'Total Volunteers',
    numberOfAmbulances: 'Number of Ambulances',
    medicalFacilities: 'Doctor & Medical Facilities',
    medicalPlaceholder: 'e.g., 2 veterinary doctors, X-ray, surgery room',
    saveDetails: 'Save Details',
    detailsUpdated: 'Facility details updated!',
    failedUpdateDetails: 'Failed to update details. Please try again.',
    failedUpdateName: 'Failed to update name.',
    ngoDetails: 'NGO Details',
    contact: 'Contact',
    established: 'Established',
    beds: 'Beds',
    capacity: 'Capacity',
    volunteers: 'Volunteers',
    ambulances: 'Ambulances',
    location: 'Location',
  },
  hi: {
    // Common
    cancel: 'रद्द करें',
    close: 'बंद करें',
    ok: 'ठीक है',
    confirm: 'पुष्टि करें',
    save: 'सहेजें',
    edit: 'संपादित करें',
    error: 'त्रुटि',
    success: 'सफल',
    loading: 'लोड हो रहा है...',
    english: 'English',
    hindi: 'हिन्दी (Hindi)',
    language: 'भाषा',
    selectLanguage: 'भाषा चुनें',
    darkMode: 'डार्क मोड',
    logout: 'लॉग आउट',
    logoutConfirm: 'क्या आप वाकई लॉग आउट करना चाहते हैं?',
    ngoLogoutConfirm: 'क्या आप वाकई पशु रक्षा से लॉग आउट करना चाहते हैं?',
    notSpecified: 'निर्दिष्ट नहीं',
    anonymous: 'अज्ञात',
    na: 'उपलब्ध नहीं',

    // Status
    statusPending: 'लंबित',
    statusInProgress: 'प्रगति पर',
    statusResolved: 'हल किया गया',
    statusTransferred: 'स्थानांतरित',

    // Tabs
    tabHome: 'होम',
    tabMyReports: 'मेरी रिपोर्ट',
    tabCases: 'केस',
    tabProfile: 'प्रोफ़ाइल',

    // Login
    welcomeBack: 'वापस स्वागत है',
    loginSubtitle: 'साइन इन करने के लिए अपना विवरण दर्ज करें।',
    volunteer: 'स्वयंसेवक',
    ngo: 'एनजीओ',
    google: 'Google',
    orContinueWith: 'या इसके साथ जारी रखें',
    emailAddress: 'ईमेल पता',
    password: 'पासवर्ड',
    forgotPassword: 'पासवर्ड भूल गए?',
    signIn: 'साइन इन करें',
    enterEmailPassError: 'कृपया ईमेल और पासवर्ड दोनों दर्ज करें।',
    authInitializing: 'प्रमाणीकरण सेवा शुरू हो रही है। कृपया थोड़ी देर बाद प्रयास करें।',
    signInFailed: 'साइन इन विफल',
    googleSignIn: 'Google साइन इन',
    resetPasswordTitle: 'पासवर्ड रीसेट करें',
    forgotPasswordHint: 'पासवर्ड रीसेट निर्देश प्राप्त करने के लिए ऊपर अपना ईमेल दर्ज करें, या support@pashuraksha.com पर संपर्क करें।',

    // Details onboarding
    finalSteps: 'अंतिम चरण',
    confirmRolePhone: 'आगे बढ़ने के लिए अपनी भूमिका और फ़ोन नंबर दर्ज करें।',
    citizen: 'नागरिक',
    fullName: 'पूरा नाम',
    phoneNumber: 'फ़ोन नंबर',
    shelterAddress: 'आश्रय/कार्यालय का पता',
    gpsLocation: 'GPS लोकेशन',
    requiredForNgos: 'एनजीओ के लिए आवश्यक',
    share: 'साझा करें',
    confirmFinish: 'पुष्टि करें और पूरा करें',
    incompleteDetails: 'अधूरा विवरण',
    enterValidPhone: 'कृपया 10 अंकों का मान्य फ़ोन नंबर दर्ज करें।',
    ngoDetailsMissing: 'एनजीओ विवरण अधूरा',
    ngoMustProvide: 'एनजीओ को पता और GPS लोकेशन देना आवश्यक है।',
    welcomeToPashu: 'पशु रक्षा में आपका स्वागत है!',
    permissionNeeded: 'अनुमति आवश्यक',
    allowLocationNgo: 'अपने एनजीओ की लोकेशन सेट करने के लिए लोकेशन अनुमति दें।',

    // Citizen Home
    welcomeBackComma: 'वापस स्वागत है,',
    emergencyHelp: 'आपातकालीन सहायता',
    emergencySub: 'कोई पशु संकट में है? तुरंत रिपोर्ट करें।',
    reportEmergency: 'आपातकालीन रिपोर्ट करें',
    myReportedCases: 'मेरी रिपोर्ट किए गए केस',
    seeAll: 'सभी देखें',
    noReportsYet: 'अभी तक कोई रिपोर्ट नहीं।',
    successStories: 'सफलता की कहानियाँ',
    savedThisMonth: 'इस महीने बचाए गए',
    noSuccessStories: 'अभी तक कोई सफलता कहानी नहीं।',
    rescueResolved: 'बचाव सफल',
    locationUnavailable: 'लोकेशन उपलब्ध नहीं',

    // Citizen Cases
    haventReportedYet: 'आपने अभी तक कोई केस रिपोर्ट नहीं किया है।',
    locationDetails: 'लोकेशन विवरण',

    // Citizen Profile
    citizenVolunteer: 'नागरिक स्वयंसेवक',
    casesSolved: 'हल किए गए केस',
    reportsFiled: 'दर्ज रिपोर्ट',
    account: 'खाता',
    myReports: 'मेरी रिपोर्ट',
    notifications: 'सूचनाएँ',
    logOut: 'लॉग आउट',

    // Report Form
    reportIncident: 'घटना की रिपोर्ट करें',
    takePhoto: 'फ़ोटो लें',
    gallery: 'गैलरी',
    whatAnimal: 'यह कौन सा पशु है?',
    typeAnimalName: 'पशु का नाम लिखें...',
    conditionOfAnimal: 'पशु की स्थिति',
    selectCondition: 'स्थिति चुनें...',
    describeCondition: 'स्थिति का वर्णन करें...',
    additionalDetailsOptional: 'कोई अतिरिक्त जानकारी? (वैकल्पिक)',
    animalLocation: 'पशु की लोकेशन',
    landmarkHint: 'पहचान चिह्न, सड़क या क्षेत्र का नाम',
    locationPlaceholder: 'जैसे: सिटी मॉल के पास, एमजी रोड',
    gpsCaptured: 'GPS लोकेशन मिल गई',
    fetchingGps: 'GPS लोकेशन ली जा रही है...',
    submitReport: 'रिपोर्ट सबमिट करें',
    missingInfo: 'अधूरी जानकारी',
    provideAllInfo: 'कृपया फ़ोटो, पशु का प्रकार, स्थिति और लोकेशन दर्ज करें।',
    reportSubmitted: 'रिपोर्ट सबमिट हो गई! एनजीओ को सूचित किया गया।',
    cameraPermissionMsg: 'फ़ोटो लेने के लिए कैमरा अनुमति आवश्यक है।',
    locationPermissionMsg: 'आस-पास के केस रिपोर्ट करने के लिए लोकेशन अनुमति दें।',
    leaveReportTitle: 'रुकिए... कृपया मुझे छोड़कर मत जाइए',
    leaveReportMsg: 'मैं अभी भी यहाँ मदद का इंतज़ार कर रहा हूँ। अगर आप अभी चले गए, तो मेरी रिपोर्ट नहीं भेजी जाएगी। क्या आप मेरे लिए रुककर इसे पूरा करेंगे?',
    stayAndHelp: 'रुकें और मदद करें',
    leaveAnyway: 'फिर भी जाएँ',

    // NGO Home
    nearbyCases: 'आस-पास के केस',
    nearbyCasesSub: 'अपने बचाव क्षेत्र में संकट रिपोर्ट देखें।',
    checkNow: 'अभी देखें',
    urgentReports: 'तत्काल रिपोर्ट',
    noUrgentCases: 'आस-पास कोई तत्काल केस नहीं है। बढ़िया!',
    holdToRescueHint: 'दबाकर रखें',
    rescue: 'बचाव',
    holdShort: 'दबाएं...',
    holdToAcceptRescue: 'स्वीकार करने के लिए दबाए रखें',
    keepHolding: 'दबाए रखें...',
    calculating: 'गणना हो रही है...',
    locationUnknown: 'लोकेशन अज्ञात',
    locationNotSpecified: 'लोकेशन निर्दिष्ट नहीं',
    fetchingRealtime: 'पशु रक्षा डेटाबेस से लाइव डेटा लिया जा रहा है।',
    caseAcceptedMsg: 'केस आपके चल रहे कार्यों में जोड़ दिया गया है!',
    viewOngoing: 'चल रहे केस देखें',
    tooSlow: 'देर हो गई',
    alreadyAccepted: 'एक अन्य एनजीओ ने यह केस पहले ही स्वीकार कर लिया है।',
    unableToAccept: 'अभी इस केस को स्वीकार नहीं किया जा सकता।',
    postedOn: 'पोस्ट की तारीख',
    reportedBy: 'रिपोर्टकर्ता',
    condition: 'स्थिति',
    additionalNotes: 'अतिरिक्त विवरण',
    caseLabel: 'केस',

    // NGO Cases
    ngoCaseCenter: 'एनजीओ केस केंद्र',
    active: 'सक्रिय',
    completed: 'पूर्ण',
    noActiveCases: 'कोई सक्रिय केस नहीं है।',
    noCompletedCases: 'अभी तक कोई पूर्ण केस नहीं है।',
    resolve: 'हल करें',
    transfer: 'ट्रांसफ़र',
    resolveCaseTitle: 'केस हल करें',
    resolveCaseMsg: 'पुष्टि करें कि पशु का बचाव और उपचार हो गया है?',
    caseMarkedResolved: 'केस हल के रूप में चिह्नित हो गया!',
    failedResolve: 'केस हल करने में विफल',
    requestSent: 'अनुरोध भेजा गया',
    transferSentMsg: 'ट्रांसफ़र अनुरोध एनजीओ को भेज दिया गया है। स्वीकार करने पर स्थिति बदल जाएगी।',
    failedTransfer: 'ट्रांसफ़र अनुरोध भेजने में विफल',
    acceptedOn: 'स्वीकार की तारीख',
    reporterContact: 'रिपोर्टकर्ता संपर्क',
    closeDetails: 'बंद करें',
    selectNgoTransfer: 'ट्रांसफ़र के लिए एनजीओ चुनें',
    verified: 'सत्यापित',

    // NGO Notifications
    transferRequestTitle: 'केस ट्रांसफ़र अनुरोध',
    wantsToTransfer: 'एक केस ट्रांसफ़र करना चाहता है:',
    messageLabel: 'संदेश:',
    decline: 'अस्वीकार',
    accept: 'स्वीकार',
    accepted: 'स्वीकृत',
    declined: 'अस्वीकृत',
    noNotifications: 'कोई नई सूचना नहीं।',
    caseAcceptedTitle: 'केस स्वीकार किया गया',
    requestDeclinedTitle: 'अनुरोध अस्वीकार किया गया',
    caseAddedOngoing: 'केस आपकी सक्रिय सूची में जोड़ दिया गया है।',
    transferDeclinedMsg: 'ट्रांसफ़र अनुरोध अस्वीकार कर दिया गया।',

    // NGO Profile
    verifiedPartner: 'सत्यापित बचाव भागीदार',
    ngoRepresentative: 'एनजीओ प्रतिनिधि',
    activeCases: 'सक्रिय केस',
    transferred: 'स्थानांतरित',
    seeDetails: 'विवरण देखें',
    ngoDashboard: 'एनजीओ डैशबोर्ड',
    teamCommunication: 'टीम संवाद',
    profileSettings: 'प्रोफ़ाइल सेटिंग्स',
    safeLogOut: 'सुरक्षित लॉग आउट',
    editFacilityDetails: 'सुविधा विवरण संपादित करें',
    suitableFor: 'किन पशुओं के लिए उपयुक्त',
    numberOfBeds: 'बेड की संख्या',
    totalAnimalCapacity: 'कुल पशु क्षमता',
    totalVolunteers: 'कुल स्वयंसेवक',
    numberOfAmbulances: 'एम्बुलेंस की संख्या',
    medicalFacilities: 'डॉक्टर और चिकित्सा सुविधाएँ',
    medicalPlaceholder: 'जैसे: 2 पशु चिकित्सक, एक्स-रे, सर्जरी कक्ष',
    saveDetails: 'विवरण सहेजें',
    detailsUpdated: 'सुविधा विवरण अपडेट हो गया!',
    failedUpdateDetails: 'विवरण अपडेट करने में विफल। कृपया पुनः प्रयास करें।',
    failedUpdateName: 'नाम अपडेट करने में विफल।',
    ngoDetails: 'एनजीओ विवरण',
    contact: 'संपर्क',
    established: 'स्थापित',
    beds: 'बेड',
    capacity: 'क्षमता',
    volunteers: 'स्वयंसेवक',
    ambulances: 'एम्बुलेंस',
    location: 'लोकेशन',
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
  translateStatus: (status?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'en' || saved === 'hi') {
          setLanguageState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    SecureStore.setItemAsync(LANGUAGE_STORAGE_KEY, lang).catch(() => {});
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => translations[language][key] || translations.en[key] || key,
    [language]
  );

  const translateStatus = useCallback(
    (status?: string): string => {
      const normalized = String(status || 'PENDING').trim().toUpperCase();
      if (normalized === 'IN PROGRESS') return t('statusInProgress');
      if (normalized === 'RESOLVED') return t('statusResolved');
      if (normalized === 'TRANSFERRED') return t('statusTransferred');
      return t('statusPending');
    },
    [t]
  );

  const value = useMemo(
    () => ({ language, setLanguage, t, translateStatus }),
    [language, setLanguage, t, translateStatus]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
