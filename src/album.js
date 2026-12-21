// IndexedDB stores image bytes, not temporary blob: URLs. A record can still
// contain a data URL from 0.3.2. Read it without rewriting the user's library.
const images = new Map();
const fields = ["photo", "thumb", "preview"];

// Keep the newest cover, even when an older observation has a nickname.
// Unknown subjects must not all end up in the same group.
export function groupRecords(records, book) {
  const grouped = new Map();
  for (const record of records) {
    const key = book[record.id] ? record.id : record.stamp;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(record);
  }
  return grouped;
}

// Only display images that came from the local capture or IndexedDB.
// A legacy record can have only the original, with no thumbnail.
export function albumImage(record, full = false) {
  const valid = (value) =>
    typeof value === "string" &&
    (images.has(value) || /^data:image\/(?:jpeg|png|webp);base64,/.test(value));
  if (!record) return "";
  const { thumb, photo } = record;
  if (!full && valid(thumb)) return thumb;
  if (valid(photo)) return photo;
  return full && valid(thumb) ? thumb : "";
}

function storedImage(source) {
  if (typeof source !== "string") return source;
  if (source.startsWith("blob:")) {
    const original = images.get(source);
    if (!original) throw Error("Unknown photo reference");
    return original;
  }
  const header = source.match(/^data:(image\/(?:jpeg|png|webp));base64,/);
  if (!header) return source;
  const bytes = atob(source.slice(header[0].length));
  const data = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) data[i] = bytes.charCodeAt(i);
  return new Blob([data], { type: header[1] });
}

function load(row) {
  for (const field of fields) {
    const value = row[field];
    if (value instanceof Blob) {
      const url = URL.createObjectURL(value);
      images.set(url, value);
      row[field] = url;
    }
  }
  return row;
}
function release(url) {
  if (images.delete(url)) URL.revokeObjectURL(url);
}
export function releaseRecord(record) {
  for (const field of fields) release(record[field]);
}
export function releasePreview(record) {
  release(record.preview);
}
export function photoData(url) {
  if (!images.has(url)) return Promise.resolve(url);
  return new Promise((ok, fail) => {
    const reader = new FileReader();
    reader.onload = () => ok(reader.result);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(images.get(url));
  });
}

let db;
export function openLibrary() {
  return new Promise((ok, fail) => {
    const open = indexedDB.open("brizna", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("photos", { keyPath: "stamp" });
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      db = open.result;
      db.onversionchange = () => db.close();
      const tx = db.transaction("photos");
      const store = tx.objectStore("photos");
      const records = [];
      // Read the original base64 format in bounded batches. New photographs
      // are file-backed Blobs which need not be decoded to populate a list.
      const size = 20;
      const batch = (end) => {
        const get = store.getAll(
          end === undefined ? null : IDBKeyRange.lowerBound(end, true),
          size,
        );
        get.onsuccess = () => {
          for (const row of get.result) records.push(load(row));
          if (get.result.length === size) batch(get.result[size - 1].stamp);
        };
      };
      batch();
      tx.oncomplete = () => ok(records.reverse());
      tx.onabort = () => fail(tx.error);
    };
  });
}
export function write(record, remove = false) {
  return new Promise((ok, fail) => {
    const row = { ...record };
    if (!remove)
      for (const field of fields)
        if (row[field]) row[field] = storedImage(row[field]);
    const tx = db.transaction("photos", "readwrite");
    const store = tx.objectStore("photos");
    if (remove) store.delete(record.stamp);
    else store.put(row);
    tx.oncomplete = () => {
      if (remove) releaseRecord(record);
      ok();
    };
    tx.onabort = () => fail(tx.error);
  });
}
