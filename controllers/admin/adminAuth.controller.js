const db = require("../../config/db");

// 🔹 LOGIN PAGE
exports.loginPage = (req, res) => {
  res.render("admin/login", { 
    layout: false,   // 🔥 IMPORTANT (login pe layout nahi chahiye)
    error: null 
  });
};

// 🔹 LOGIN
exports.login = async (req, res) => {
  const { email, password } = req.body;

  const [rows] = await db.query(
    "SELECT * FROM admin_login WHERE email = ? LIMIT 1",
    [email]
  );

  if (rows.length === 0) {
    return res.render("admin/login", { layout: false, error: "Invalid email" });
  }

  const admin = rows[0];

  if (password !== admin.password) {
    return res.render("admin/login", { layout: false, error: "Invalid password" });
  }

  req.session.admin = {
    id: admin.id,
    email: admin.email,
  };

  res.redirect("/admin/dashboard");
};

// 🔹 DASHBOARD
// exports.dashboard = (req, res) => {
//   if (!req.session.admin) {
//     return res.redirect("/admin/login");
//   }

//   res.render("admin/dashboard", {
//     pageTitle: "Dashboard",
//     activePage: "dashboard",
//     admin: req.session.admin,
//   });
// };

// 🔹 LOGOUT
exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect("/admin/login");
  });
};