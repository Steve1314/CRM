const mongoose = require('mongoose');

const confirmationSchema = new mongoose.Schema({
  confirmationNumber: { type: String, unique: true },
  clientName: { type: String, required: true },
  clientEmail: { type: String, required: true },
  clientPhone: { type: String },
  companyName: { type: String },
  address: { type: String },
  city: { type: String },
  state: { type: String },
  zipCode: { type: String },
  website: { type: String },
  contactTitle: { type: String },
  industry: { type: String },
  source: { type: String },
  title: { type: String }, // Subject line or internal title
  description: { type: String }, // Internal description
  details: { type: String, required: true }, // Main confirmation content
  status: {
    type: String,
    enum: ['Draft', 'Pending Review', 'Approved', 'Sent', 'Rejected'],
    default: 'Draft'
  },
  // --- New Fields (Common) ---
  startTime: { type: Date },
  completionTime: { type: Date },
  pseudoName: { type: String },
  saleClosedBy: { type: String },
  extensionNumber: { type: String },
  firstName: { type: String },
  lastName: { type: String },
  additionalNumbers: { type: String },
  currentLEC: { type: String },
  customerCellNumber: { type: String },
  // --- New Fields (Confirmation Specific) ---
  idProcess: { type: String },
  supportComments: { type: String },
  saleDate: { type: Date },
  callRecReceived: { type: String }, // e.g., 'Yes', 'No'
  supportNotes: { type: String },
  // ------------------
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  currency: { type: String, default: 'INR' },
  subtotal: { type: Number, default: 0 },
  discountType: { type: String, enum: ['flat', 'percent'], default: 'flat' },
  discountValue: { type: Number, default: 0 },
  taxPercent: { type: Number, default: 0 },
  taxAmount: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  validUntil: { type: Date },
  terms: { type: String },
  paymentTerms: { type: String },
  deliveryTerms: { type: String },
  leadId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' },
  salesPerson: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  supportPerson: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

confirmationSchema.pre('save', async function() {
  this.updatedAt = Date.now();
  
  if (!this.confirmationNumber) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Confirmation').countDocuments({
      createdAt: { 
        $gte: new Date(year, 0, 1),
        $lt: new Date(year + 1, 0, 1)
      }
    });
    this.confirmationNumber = `CONF-${year}-${(count + 1).toString().padStart(4, '0')}`;
  }
});

module.exports = mongoose.model('Confirmation', confirmationSchema);
