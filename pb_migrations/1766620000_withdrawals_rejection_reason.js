/// <reference path="../pb_data/types.d.ts" />

// Thêm trường `rejectionReason` (lý do từ chối rút tiền) vào bảng withdrawals.
// Cùng id với pb_collections.json để lần import sau không tạo lại trường.
migrate((db) => {
  const dao = new Dao(db);
  let collection;
  try {
    collection = dao.findCollectionByNameOrId("withdrawals");
  } catch (_) {
    return; // Chưa có bảng (CSDL mới): pb_collections.json đã chứa trường này.
  }
  if (collection.schema.getFieldByName("rejectionReason")) return;
  collection.schema.addField(new SchemaField({
    id: "wdr00007",
    name: "rejectionReason",
    type: "text",
    required: false,
    options: { min: null, max: 500, pattern: "" },
  }));
  dao.saveCollection(collection);
}, (db) => {
  const dao = new Dao(db);
  let collection;
  try {
    collection = dao.findCollectionByNameOrId("withdrawals");
  } catch (_) {
    return;
  }
  collection.schema.removeField("wdr00007");
  dao.saveCollection(collection);
});
