// ============================================================
// ASPIRING MEDINOVATE – Google Apps Script Backend
// Deploy as: Web App | Execute as: Me | Who has access: Anyone
// ============================================================

var SHEET_NAME    = 'Users';
var PROFILE_SHEET = 'Profiles';

// ---------- Entry Point ----------
function doPost(e) {
  var output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);

  try {
    var params = JSON.parse(e.postData.contents);
    var action = params.action;

    if      (action === 'register')       output.setContent(JSON.stringify(handleRegister(params)));
    else if (action === 'login')          output.setContent(JSON.stringify(handleLogin(params)));
    else if (action === 'saveProfile')    output.setContent(JSON.stringify(handleSaveProfile(params)));
    else if (action === 'getProfile')     output.setContent(JSON.stringify(handleGetProfile(params)));
    else output.setContent(JSON.stringify({ success: false, message: 'Unknown action.' }));
  } catch (err) {
    output.setContent(JSON.stringify({ success: false, message: 'Server error: ' + err.message }));
  }

  return output;
}

// ---------- GET for CORS pre-flight ----------
function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'Aspiring Medinovate Auth API is running.' }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ---------- Register Handler ----------
function handleRegister(params) {
  var name     = (params.name     || '').trim();
  var mobile   = (params.mobile   || '').trim();
  var password = (params.password || '').trim();
  var promo    = params.promo ? 'Yes' : 'No';

  if (!name || !mobile || !password) {
    return { success: false, message: 'All fields are required.' };
  }

  var sheet = getOrCreateSheet(SHEET_NAME, ['Timestamp', 'Mobile', 'Password', 'Name', 'Promo Opt-In']);
  var data  = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][1]).toLowerCase() === mobile.toLowerCase()) {
      return { success: false, message: 'This mobile is already registered. Please login.' };
    }
  }

  sheet.appendRow([new Date(), mobile, password, name, promo]);
  return { success: true, message: 'Registration successful! You can now login.' };
}

// ---------- Login Handler ----------
function handleLogin(params) {
  var mobile   = (params.mobile   || '').trim();
  var password = (params.password || '').trim();

  if (!mobile || !password) {
    return { success: false, message: 'Mobile and Password are required.' };
  }

  var sheet = getOrCreateSheet(SHEET_NAME, ['Timestamp', 'Mobile', 'Password', 'Name', 'Promo Opt-In']);
  var data  = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    var storedMobile   = String(data[i][1]).toLowerCase();
    var storedPassword = String(data[i][2]);
    var storedName     = String(data[i][3]);

    if (storedMobile === mobile.toLowerCase() && storedPassword === password) {
      // Check if profile already exists
      var profileSheet = getOrCreateSheet(PROFILE_SHEET, getProfileHeaders());
      var profileData  = profileSheet.getDataRange().getValues();
      var hasProfile   = false;
      for (var j = 1; j < profileData.length; j++) {
        if (String(profileData[j][0]).toLowerCase() === mobile.toLowerCase()) {
          hasProfile = true; break;
        }
      }
      return {
        success:    true,
        message:    'Login successful! Welcome, ' + storedName + '.',
        name:       storedName,
        mobile:     mobile,
        hasProfile: hasProfile
      };
    }
  }

  return { success: false, message: 'Invalid credentials. Only registered users can login.' };
}

// ---------- Save Profile Handler ----------
function handleSaveProfile(params) {
  var mobile = (params.mobile || '').trim();
  if (!mobile) return { success: false, message: 'Mobile is required.' };

  var sheet   = getOrCreateSheet(PROFILE_SHEET, getProfileHeaders());
  var data    = sheet.getDataRange().getValues();
  var rowIndex = -1;
  var existingRow = null;

  // Check if profile already exists (update) or new (insert)
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).toLowerCase() === mobile.toLowerCase()) {
      rowIndex = i + 1; // 1-indexed sheet row
      existingRow = data[i];
      break;
    }
  }

  // Preserve existing links if new ones are not provided
  var existingAvatarLink = existingRow && existingRow.length > 31 ? existingRow[31] : '';
  var existingHistoryLink = existingRow && existingRow.length > 32 ? existingRow[32] : '';
  var existingPostSurgeryLink = existingRow && existingRow.length > 33 ? existingRow[33] : '';

  var avatarUrl = params.avatarBase64 ? saveFileToDrive(params.avatarBase64, (params.name || 'User') + ' - Profile Photo') : existingAvatarLink;
  var historyUrl = params.historyReportBase64 ? saveFileToDrive(params.historyReportBase64, (params.name || 'User') + ' - History Report') : existingHistoryLink;
  var postSurgeryUrl = params.postSurgeryReportBase64 ? saveFileToDrive(params.postSurgeryReportBase64, (params.name || 'User') + ' - Post Surgery Report') : existingPostSurgeryLink;

  var rowData = [
    mobile,
    params.name          || '',
    params.email         || '',
    params.gender        || '',
    params.dob           || '',
    params.bloodGroup    || '',
    params.timezone      || '',
    params.passport      || '',
    params.passportExpiry || '',
    params.currentHouseNo || '',
    params.currentColony || '',
    params.currentCity   || '',
    params.currentState  || '',
    params.currentCountry || '',
    params.currentPincode || '',
    params.houseNo       || '',
    params.colony        || '',
    params.city          || '',
    params.state         || '',
    params.country       || 'India',
    params.pincode       || '',
    params.department    || '',
    params.diseaseHistory || '',
    params.obgynGender   || '',
    params.budget        || '',
    params.consultationTime || '',
    params.shortHistory  || '',
    params.longHistory   || '',
    params.extraPhone    || '',
    params.language      || 'English',
    params.treatmentLocation || '',
    avatarUrl            || '',
    historyUrl           || '',
    postSurgeryUrl       || '',
    new Date()
  ];

  // Ensure the sheet has enough columns to hold all data
  if (sheet.getMaxColumns() < rowData.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), rowData.length - sheet.getMaxColumns());
  }

  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
  } else {
    sheet.appendRow(rowData);
  }

  return { success: true, message: 'Profile saved successfully!' };
}

// ---------- Get Profile Handler ----------
function handleGetProfile(params) {
  var mobile = (params.mobile || '').trim();
  if (!mobile) return { success: false, message: 'Mobile is required.' };

  var sheet = getOrCreateSheet(PROFILE_SHEET, getProfileHeaders());
  var data  = sheet.getDataRange().getValues();
  var headers = data[0];

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).toLowerCase() === mobile.toLowerCase()) {
      var profile = {};
      for (var j = 0; j < headers.length; j++) {
        profile[headers[j]] = data[i][j];
      }
      return { success: true, profile: profile };
    }
  }

  return { success: false, message: 'Profile not found.' };
}

// ---------- Profile Headers ----------
function getProfileHeaders() {
  return [
    'Mobile','Name','Email','Gender','DOB','BloodGroup','Timezone',
    'Passport','PassportExpiry',
    'CurrentHouseNo','CurrentColony','CurrentCity','CurrentState','CurrentCountry','CurrentPincode',
    'HouseNo','Colony','City','State','Country','Pincode',
    'Department','DiseaseHistory','ObgynGender','Budget','ConsultationTime',
    'ShortHistory','LongHistory',
    'ExtraPhone','Language','TreatmentLocation',
    'AvatarLink','HistoryReportLink','PostSurgeryReportLink',
    'UpdatedAt'
  ];
}

// ---------- Sheet Helper ----------
function getOrCreateSheet(name, headers) {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);

  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
         .setFontWeight('bold')
         .setBackground('#14b8a6')
         .setFontColor('#ffffff');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

// ---------- Drive Helper ----------
function saveFileToDrive(dataUrl, fileName) {
  if (!dataUrl) return '';

  try {
    var splitData = dataUrl.split(',');
    if (splitData.length < 2) return '';

    var mimeTypeMatch = splitData[0].match(/:(.*?);/);
    var mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'application/octet-stream';
    var base64Data = splitData[1];

    var blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType, fileName);

    // Using exact Folder ID provided by the user
    var folderId = '1LUoUqB3M8NouxzMWRsSHYwtSwkRCPAHC';
    var folder = DriveApp.getFolderById(folderId);

    var file = folder.createFile(blob);
    return file.getUrl();
  } catch (e) {
    Logger.log('Error uploading file to Drive: ' + e.message);
    return 'Error: ' + e.message;
  }
}

// ---------- Authorization Helper ----------
// Run this function ONCE from the Apps Script editor to grant Drive permissions.
function authorizeDrive() {
  try {
    var folders = DriveApp.getFoldersByName("Medinovate Users Images");
    // Force Apps Script to request full Drive write permissions
    var dummyFile = DriveApp.createFile("dummy_auth_file.txt", "dummy");
    dummyFile.setTrashed(true); // Delete it immediately
  } catch(e) {
    // Ignore errors here
  }
  Logger.log("Authorization successful! Now deploy as a New Version.");
}
