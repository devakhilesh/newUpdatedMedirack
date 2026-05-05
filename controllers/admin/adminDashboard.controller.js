exports.dashboardPage = (req, res) => {
  if (!req.session.admin) {
    return res.redirect("/admin/login");
  }

  res.render("admin/dashboard", {
    pageTitle: "Dashboard",
    activePage: "dashboard",
    admin: req.session.admin,
  });
};