import mongoose, { Schema } from "mongoose";

const organizationSchema = new Schema({
  name: { type: String, required: true },
  ownerId: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now },
});

const organizationMemberSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
  userId: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const userRoleSchema = new Schema({
  userId: { type: String, required: true },
  role: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const customerSchema = new Schema({
  organizationId: { type: String, required: true },
  name: { type: String, required: true },
  company: String,
  email: String,
  phone: String,
  status: { type: String, default: "lead" },
  tags: [String],
  notes: String,
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const activitySchema = new Schema({
  customerId: { type: String, required: true },
  organizationId: { type: String, required: true },
  createdBy: { type: String, required: true },
  kind: { type: String, required: true },
  title: { type: String, required: true },
  body: String,
  occurredAt: { type: Date, default: Date.now },
});

const productSchema = new Schema({
  organizationId: { type: String, required: true },
  categoryId: String,
  supplierId: String,
  sku: { type: String, required: true },
  name: { type: String, required: true },
  description: String,
  unit: { type: String, default: "unit" },
  barcode: String,
  costPrice: { type: Number, default: 0 },
  salePrice: { type: Number, default: 0 },
  lowStockThreshold: { type: Number, default: 0 },
  imageUrl: String,
  isActive: { type: Boolean, default: true },
  createdBy: String,
  createdAt: { type: Date, default: Date.now },
});

const categorySchema = new Schema({
  organizationId: { type: String, required: true },
  parentId: String,
  name: { type: String, required: true },
  description: String,
  createdBy: String,
  createdAt: { type: Date, default: Date.now },
});

const supplierSchema = new Schema({
  organizationId: { type: String, required: true },
  name: { type: String, required: true },
  email: String,
  phone: String,
  address: String,
  notes: String,
  createdBy: String,
  createdAt: { type: Date, default: Date.now },
});

const warehouseSchema = new Schema({
  organizationId: { type: String, required: true },
  name: { type: String, required: true },
  code: String,
  address: String,
  isDefault: { type: Boolean, default: false },
  createdBy: String,
  createdAt: { type: Date, default: Date.now },
});

const stockSchema = new Schema({
  organizationId: { type: String, required: true },
  productId: { type: String, required: true },
  warehouseId: { type: String, required: true },
  quantity: { type: Number, default: 0 },
});

// Sales
const orderSchema = new Schema({
  organizationId: { type: String, required: true },
  customerId: String,
  orderNumber: { type: String, required: true },
  status: { type: String, required: true },
  orderDate: { type: Date, required: true },
  subtotal: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  notes: String,
  createdBy: String,
  createdAt: { type: Date, default: Date.now },
});

const orderItemSchema = new Schema({
  orderId: { type: String, required: true },
  productId: String,
  description: String,
  quantity: { type: Number, required: true },
  unitPrice: { type: Number, required: true },
  lineTotal: { type: Number, required: true },
});

const invoiceSchema = new Schema({
  organizationId: { type: String, required: true },
  customerId: String,
  invoiceNumber: { type: String, required: true },
  status: { type: String, required: true },
  issueDate: { type: Date, required: true },
  dueDate: Date,
  subtotal: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  amountPaid: { type: Number, default: 0 },
  notes: String,
  createdBy: String,
  createdAt: { type: Date, default: Date.now },
});

const invoiceItemSchema = new Schema({
  invoiceId: { type: String, required: true },
  productId: String,
  description: String,
  quantity: { type: Number, required: true },
  unitPrice: { type: Number, required: true },
  lineTotal: { type: Number, required: true },
});

const quotationSchema = new Schema({
  organizationId: { type: String, required: true },
  customerId: String,
  quoteNumber: { type: String, required: true },
  status: { type: String, required: true },
  quoteDate: { type: Date, required: true },
  validUntil: Date,
  subtotal: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  notes: String,
  createdBy: String,
  createdAt: { type: Date, default: Date.now },
});

const quotationItemSchema = new Schema({
  quotationId: { type: String, required: true },
  productId: String,
  description: String,
  quantity: { type: Number, required: true },
  unitPrice: { type: Number, required: true },
  lineTotal: { type: Number, required: true },
});

const paymentSchema = new Schema({
  organizationId: { type: String, required: true },
  invoiceId: { type: String, required: true },
  amount: { type: Number, required: true },
  method: { type: String, required: true },
  paidAt: { type: Date, required: true },
  reference: String,
  notes: String,
  createdBy: String,
  createdAt: { type: Date, default: Date.now },
});

// Export all models (singleton patterns to avoid overwriting during HMR)
export const Organization =
  mongoose.models.Organization || mongoose.model("Organization", organizationSchema);
export const OrganizationMember =
  mongoose.models.OrganizationMember ||
  mongoose.model("OrganizationMember", organizationMemberSchema);
export const UserRole = mongoose.models.UserRole || mongoose.model("UserRole", userRoleSchema);
export const Customer = mongoose.models.Customer || mongoose.model("Customer", customerSchema);
export const Activity = mongoose.models.Activity || mongoose.model("Activity", activitySchema);
export const Product = mongoose.models.Product || mongoose.model("Product", productSchema);
export const Category = mongoose.models.Category || mongoose.model("Category", categorySchema);
export const Supplier = mongoose.models.Supplier || mongoose.model("Supplier", supplierSchema);
export const Warehouse = mongoose.models.Warehouse || mongoose.model("Warehouse", warehouseSchema);
export const Stock = mongoose.models.Stock || mongoose.model("Stock", stockSchema);

export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
export const OrderItem = mongoose.models.OrderItem || mongoose.model("OrderItem", orderItemSchema);
export const Invoice = mongoose.models.Invoice || mongoose.model("Invoice", invoiceSchema);
export const InvoiceItem =
  mongoose.models.InvoiceItem || mongoose.model("InvoiceItem", invoiceItemSchema);
export const Quotation = mongoose.models.Quotation || mongoose.model("Quotation", quotationSchema);
export const QuotationItem =
  mongoose.models.QuotationItem || mongoose.model("QuotationItem", quotationItemSchema);
export const Payment = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
