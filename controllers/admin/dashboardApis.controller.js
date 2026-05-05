const db = require("../../config/db");

exports.dashboard = async (req, res) => {
  if (!req.session.admin) {
    return res.redirect("/admin/login");
  }
}


exports.getStats = async (req, res) => {
  const [[total]] = await db.query("SELECT COUNT(*) as count FROM chemist_shop_details");

  const [[approved]] = await db.query(
    "SELECT COUNT(*) as count FROM chemist_shop_details WHERE status='approved'"
  );

  const [[pending]] = await db.query(
    "SELECT COUNT(*) as count FROM chemist_shop_details WHERE status='pending'"
  );

  res.json({
    totalChemists: total.count,
    approved: approved.count,
    pending: pending.count,
  });
};



// exports.getRecentChemists = async (req, res) => {
//   const [rows] = await db.query(
//     "SELECT id, owner_name, store_name, status FROM chemist_shop_details ORDER BY id DESC LIMIT 5"
//   );

//   res.json(rows);
// };


// exports.getPendingApprovals = async (req, res) => {
//   const [rows] = await db.query(
//     "SELECT id, owner_name, store_name FROM chemist_shop_details WHERE status='pending'"
//   );

//   res.json(rows);
// };
