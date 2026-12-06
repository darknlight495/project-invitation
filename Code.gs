
/**************************************************
 * WEDDING INVITATION
 * Google Apps Script Backend
 **************************************************/

// ================================================
// CONFIGURATION
// ================================================

const SPREADSHEET_ID = '1CGzpBYeJ91aJc09brDc6Ns6t-T-xfPa6IKnf2vUgQMQ';

const TAB = {
  SET: 'Settings',
  GUEST: 'Guests',
  RSVP: 'RSVP'
};

const TIMEZONE = 'Asia/Jakarta';
// Set ADMIN_USERNAME and ADMIN_PASSWORD in Apps Script > Project Settings > Script Properties.


// ================================================
// DATABASE CONNECTION
// ================================================

function db_() {

  try {

    return SpreadsheetApp.openById(SPREADSHEET_ID);

  } catch (error) {

    throw new Error(
      'Gagal menghubungkan Google Sheets: ' + error.message
    );

  }

}


function getSheet_(sheetName) {

  const sheet = db_().getSheetByName(sheetName);

  if (!sheet) {
    throw new Error('Sheet tidak ditemukan: ' + sheetName);
  }

  return sheet;

}


// ================================================
// WEB APP ROUTING
// ================================================


function doGet(e) {
  const p = (e && e.parameter) || {};
  const callback = String(p.callback || '');
  const action = String(p.action || '');
  let response;
  try {
    const payload = p.payload ? JSON.parse(p.payload) : {};
    const session = String(p.session || '');
    let data;
    if (action === 'login') data = login_(payload);
    else if (action === 'logout') data = logout_(session);
    else {
      if (['dashboard','addGuest','importCsv'].includes(action)) adminCheck_(session);
      if (action === 'publicData') data = publicData();
      else if (action === 'publicRsvpMessages') data = publicRsvpMessages();
      else if (action === 'submitRsvp') data = submitRsvp(payload);
      else if (action === 'dashboard') data = dashboard_();
      else if (action === 'addGuest') data = addGuest_(payload);
      else if (action === 'importCsv') data = importCsv_(typeof payload === 'string' ? payload : payload.csv);
      else throw new Error('API action tidak dikenal.');
    }
    response = {ok:true, data:data};
  } catch(err) {
    response = {ok:false, error:err.message || String(err)};
  }
  const json = JSON.stringify(response).replace(/</g, '\\u003c');
  if (!/^[a-zA-Z_$][0-9a-zA-Z_$]*$/.test(callback)) {
    return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput(callback + '(' + json + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function login_(data) {
  const props = PropertiesService.getScriptProperties();
  const username = props.getProperty('ADMIN_USERNAME');
  const password = props.getProperty('ADMIN_PASSWORD');
  if (!username || !password) throw new Error('ADMIN_USERNAME dan ADMIN_PASSWORD belum diset di Script Properties.');
  if (String(data.username || '') !== username || String(data.password || '') !== password) {
    throw new Error('Username atau password salah.');
  }
  const token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put('admin:' + token, '1', 21600);
  return {session:token, expiresIn:21600};
}
function adminCheck_(token) {
  if (!token || CacheService.getScriptCache().get('admin:' + token) !== '1') {
    throw new Error('Sesi admin berakhir. Silakan login kembali.');
  }
  return true;
}
function logout_(token) {
  if (token) CacheService.getScriptCache().remove('admin:' + token);
  return true;
}

// ================================================
// DATABASE INITIALIZATION
// ================================================

function setupDatabase() {

  const ss = db_();

  makeSheet_(ss, TAB.SET, [
    ['KEY', 'VALUE'],
    ['COUPLE_NAMES', 'Nama Mempelai'],
    ['EVENT_TITLE', 'Wedding Invitation'],
    ['EVENT_DATE', '04 April 2027'],
    ['EVENT_TIME', '10:00 - Selesai'],
    ['EVENT_ADDRESS', 'Alamat acara'],
    ['MAPS_URL', 'https://maps.google.com'],
    ['ADMIN_USERNAME', 'admin'],
    ['PUBLIC_URL', '']
  ]);

  makeSheet_(ss, TAB.GUEST, [
    [
      'ID',
      'NAME',
      'PHONE',
      'CATEGORY',
      'TOKEN',
      'INVITE_URL',
      'CREATED_AT'
    ]
  ]);

  makeSheet_(ss, TAB.RSVP, [
    [
      'ID',
      'TOKEN',
      'NAME',
      'ATTENDANCE',
      'PAX',
      'MESSAGE',
      'SUBMITTED_AT'
    ]
  ]);

  return 'Database berhasil diperiksa.';

}


function makeSheet_(ss, name, headers) {

  let sheet = ss.getSheetByName(name);

  if (!sheet) {
    sheet = ss.insertSheet(name);
  }

  if (sheet.getLastRow() === 0) {

    sheet
      .getRange(
        1,
        1,
        headers.length,
        headers[0].length
      )
      .setValues(headers);

    sheet.setFrozenRows(1);

  }

}


// ================================================
// SETTINGS
// ================================================

function settings() {

  const sheet = getSheet_(TAB.SET);

  const data = sheet.getDataRange().getValues();

  const result = {};

  data.slice(1).forEach(row => {

    const key = String(row[0] || '').trim();

    if (key) {
      result[key] = row[1];
    }

  });

  return result;

}




const MUSIC_GITHUB_RAW_BASE =
  'https://raw.githubusercontent.com/darknlight495/wedding-assets/main/assets/music/';

const MUSIC_ASSET_FILES = [
  'Michael Jackson - Love Never Felt So Good.mp3',
  'Westlife - My Love.mp3'
];

function musicUrls_() {
  return MUSIC_ASSET_FILES.map(fileName =>
    MUSIC_GITHUB_RAW_BASE + encodeURIComponent(fileName)
  );
}

const PHOTO_GITHUB_RAW_BASE =
  'https://raw.githubusercontent.com/darknlight495/wedding-assets/main/assets/photo/';

const PHOTO_ASSET_FILES = [
  'Gambar 1.jpeg',
  'Gambar 2.jpeg',
  'Gambar 3.jpeg',
  'Gambar 4.jpeg',
  'Gambar 5.jpeg',
  'Gambar 6.jpeg'
];

function photoUrls_() {
  return PHOTO_ASSET_FILES.map(fileName =>
    PHOTO_GITHUB_RAW_BASE + encodeURIComponent(fileName)
  );
}

const PUBLIC_SETTING_KEYS = [
  'COUPLE_NAMES',
  'EVENT_TITLE',
  'EVENT_DATE',
  'EVENT_TIME',
  'EVENT_ADDRESS',
  'MAPS_URL',
  'GROOM_PARENTS',
  'BRIDE_PARENTS',
  'AKAD_DATETIME',
  'AKAD_DATE',
  'AKAD_TIME',
  'AKAD_ADDRESS',
  'AKAD_MAPS_URL',
  'RESEPSI_DATE',
  'RESEPSI_TIME',
  'RESEPSI_ADDRESS',
  'RESEPSI_MAPS_URL',
  'GIFT_BANK',
  'GIFT_ACCOUNT_NAME',
  'GIFT_ACCOUNT_NUMBER',
  'GIFT_BANK_2',
  'GIFT_ACCOUNT_NAME_2',
  'GIFT_ACCOUNT_NUMBER_2',
  'GALLERY_IMAGES'
];




// ================================================
// PUBLIC INVITATION DATA
// ================================================

function publicData() {

  try {

    const s = settings();

    let eventDate = '';

    if (s.EVENT_DATE instanceof Date) {

      eventDate = Utilities.formatDate(
        s.EVENT_DATE,
        TIMEZONE,
        'dd MMMM yyyy'
      );

    } else {

      eventDate = String(s.EVENT_DATE || '');

    }

    const publicSettings = {};

    PUBLIC_SETTING_KEYS.forEach(key => {
      const value = s[key];

      if (value instanceof Date) {
        const format = /DATETIME$/.test(key)
          ? "yyyy-MM-dd'T'HH:mm:ss"
          : /_TIME$/.test(key)
            ? 'HH:mm'
            : 'dd MMMM yyyy';

        publicSettings[key] = Utilities.formatDate(
          value,
          TIMEZONE,
          format
        );
      } else {
        publicSettings[key] = String(value == null ? '' : value);
      }
    });

    const result = Object.assign(publicSettings, {

      names: String(s.COUPLE_NAMES || ''),

      title: String(s.EVENT_TITLE || ''),

      date: eventDate,

      time: publicSettings.EVENT_TIME || '',

      address: String(s.EVENT_ADDRESS || ''),

      maps: String(s.MAPS_URL || ''),

      music: musicUrls_(),

      photos: photoUrls_()

    });

    Logger.log(
      'PUBLIC DATA: ' + JSON.stringify(result)
    );

    return result;

  } catch (error) {

    console.error(
      'publicData error: ' + error.message
    );

    throw new Error(
      'Gagal mengambil data undangan: ' + error.message
    );

  }

}


// ================================================
// ADMIN AUTHENTICATION
// ================================================

// ================================================
// GUEST MANAGEMENT
// ================================================

function addGuest_(data) {

  data = data || {};

  const name = String(data.name || '').trim();

  if (!name) {
    throw new Error('Nama tamu wajib diisi.');
  }

  const s = settings();

  const sheet = getSheet_(TAB.GUEST);

  const token = Utilities
    .getUuid()
    .replace(/-/g, '');

  const baseUrl = String(
    s.PUBLIC_URL
  );

  if (!baseUrl) {
    throw new Error('URL undangan publik belum tersedia.');
  }

  const inviteUrl =
    baseUrl +
    '?to=' + encodeURIComponent(name) +
    '&token=' + encodeURIComponent(token);

  sheet.appendRow([

    Utilities.getUuid(),

    name,

    String(data.phone || ''),

    String(data.category || ''),

    token,

    inviteUrl,

    new Date()

  ]);

  return inviteUrl;

}


// ================================================
// IMPORT GUEST CSV
// ================================================

function importCsv_(csv) {

  const rows = Utilities.parseCsv(String(csv || ''));

  if (!rows.length) {
    return 0;
  }

  const sheet = getSheet_(TAB.GUEST);

  const s = settings();

  const baseUrl = String(
    s.PUBLIC_URL
  );

  let imported = [];

  rows.forEach((row, index) => {

    if (
      index === 0 &&
      String(row[0] || '').toLowerCase().includes('nama')
    ) {
      return;
    }

    const name = String(row[0] || '').trim();

    if (!name) {
      return;
    }

    const token = Utilities
      .getUuid()
      .replace(/-/g, '');

    const inviteUrl =
      baseUrl +
      '?to=' + encodeURIComponent(name) +
      '&token=' + encodeURIComponent(token);

    imported.push([

      Utilities.getUuid(),

      name,

      row[1] || '',

      row[2] || '',

      token,

      inviteUrl,

      new Date()

    ]);

  });

  if (imported.length > 0) {

    sheet
      .getRange(
        sheet.getLastRow() + 1,
        1,
        imported.length,
        imported[0].length
      )
      .setValues(imported);

  }

  return imported.length;

}


// ================================================
// RSVP SUBMISSION
// ================================================

function submitRsvp(data) {

  data = data || {};

  const name = String(data.name || '').trim();

  const attendance = String(
    data.attendance || ''
  ).trim();

  const message = String(
    data.message || ''
  ).trim().slice(0, 500);

  const pax = Number(data.pax || 1);

  if (!name) {
    throw new Error('Nama wajib diisi.');
  }

  if (!['Hadir', 'Tidak Hadir'].includes(attendance)) {

    throw new Error(
      'Pilihan kehadiran tidak valid.'
    );

  }

  if (
    attendance === 'Hadir' &&
    (!Number.isInteger(pax) || pax < 1 || pax > 10)
  ) {
    throw new Error('Jumlah tamu harus antara 1 sampai 10.');
  }

  const sheet = getSheet_(TAB.RSVP);

  sheet.appendRow([

    Utilities.getUuid(),

    String(data.token || ''),

    name,

    attendance,

    attendance === 'Hadir' ? pax : 0,

    message,

    new Date()

  ]);

  return 'RSVP berhasil dikirim. Terima kasih!';

}


function publicRsvpMessages() {

  try {

    return objects_(getSheet_(TAB.RSVP))
      .map(row => ({
        name: String(row.NAME || '').trim(),
        message: String(row.MESSAGE || '').trim()
      }))
      .filter(row => row.name && row.message);

  } catch (error) {

    console.error('publicRsvpMessages error: ' + error.message);

    throw new Error(
      'Gagal mengambil ucapan RSVP: ' + error.message
    );

  }

}


// ================================================
// ADMIN DASHBOARD
// ================================================

function dashboard_() {

  const ss = db_();

  const guestSheet = ss.getSheetByName(TAB.GUEST);

  const rsvpSheet = ss.getSheetByName(TAB.RSVP);

  const guests = objects_(guestSheet);

  const rsvps = objects_(rsvpSheet);

  const latest = {};

  rsvps.forEach(row => {

    const key = row.TOKEN || row.NAME;

    latest[key] = row;

  });

  const responses = Object.values(latest);

  const attending = responses.filter(
    row => row.ATTENDANCE === 'Hadir'
  ).length;

  const notAttending = responses.filter(
    row => row.ATTENDANCE === 'Tidak Hadir'
  ).length;

  return {

    guests: guests,

    rsvps: rsvps.reverse(),

    total: guests.length,

    responded: responses.length,

    yes: attending,

    no: notAttending,

    pending: Math.max(
      0,
      guests.length - responses.length
    )

  };

}


// ================================================
// SHEET DATA CONVERTER
// ================================================

function objects_(sheet) {

  if (!sheet || sheet.getLastRow() < 2) {
    return [];
  }

  const values = sheet.getDataRange().getValues();

  const headers = values.shift();

  return values

    .filter(row => row.some(value => value !== ''))

    .map(row => {

      const object = {};

      headers.forEach((header, index) => {

        const value = row[index];

        object[header] = value instanceof Date

          ? Utilities.formatDate(
            value,
            TIMEZONE,
            'yyyy-MM-dd HH:mm:ss'
          )

          : value;

      });

      return object;

    });

}


// ================================================
// TEST FUNCTIONS
// ================================================

function testPublicData() {

  const result = publicData();

  Logger.log('HASIL PUBLIC DATA:');

  Logger.log(
    JSON.stringify(result, null, 2)
  );

  return result;

}


function testDatabaseConnection() {

  const ss = db_();

  Logger.log('Spreadsheet: ' + ss.getName());

  Logger.log(
    'Settings Sheet: ' +
    ss.getSheetByName(TAB.SET).getName()
  );

  return 'Database connection successful.';

}
