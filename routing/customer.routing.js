const express = require("express");

const customer = express();

const customerAuthRoutes = require("../routes/CustomersRoutes/customerAuth.route");

const customerDetailsRoutes = require("../routes/CustomersRoutes/customerDetails.route");

const customerAddressRoute = require("../routes/CustomersRoutes/customerAddress.route");

const customer_OrderPrescriptionRoute = require("../routes/CustomersRoutes/customerPrescription_order.route")

const customer_order_paymentProofRoute = require("../routes/CustomersRoutes/customer_order_payment.route")

const customerMedicineOrderBillRoute = require("../routes/CustomersRoutes/customer_medicine_order.route")



customer.use("/customer", customerAuthRoutes);

customer.use("/customer/details", customerDetailsRoutes);

customer.use("/customer/address", customerAddressRoute);

customer.use("/customer/prescription", customer_OrderPrescriptionRoute);

customer.use("/customer/medicine", customerMedicineOrderBillRoute);


customer.use("/customer/payment", customer_order_paymentProofRoute);

module.exports = customer;
