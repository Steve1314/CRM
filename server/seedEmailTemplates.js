const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const EmailTemplate = require('./models/EmailTemplate');

const templates = [
  {
    name: 'Bill Payment Reminder',
    subject: 'Spectrum Business: Bill_Payment_Reminder: Setup Autopay',
    body: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 650px; margin: 0 auto; border: 1px solid #eee; padding: 25px; border-radius: 8px;">
        <p>Dear Spectrum Customer,</p>
        <p>We hope this email finds you well. Please log in to your Spectrum account <a href="https://www.spectrumbusiness.net/" style="color: #005a9c; text-decoration: underline;">"https://www.spectrumbusiness.net/"</a> and set up the autopay or pay the bill and get $5 discount.</p>
        
        <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Account Number:</strong> {{accountNumber}}</p>
          <p style="margin: 5px 0;"><strong>Security Code:</strong> {{securityCode}}</p>
          <p style="margin: 5px 0;">Your total due amount: <strong>\${{totalDue}}</strong> of which: <strong>\${{pastDue}}</strong> is past due, for the Location: {{location}}</p>
        </div>

        <p style="color: #d9534f; font-weight: bold;">Toll-Free Customer Service/Billing : +1(800) 314-7195 ($5 Extra Charge)</p>
        
        <p>If you have any questions or need assistance with setting up autopay, don't hesitate to contact our dedicated customer service team. We're here to help you every step of the way.</p>
        <p>Thank you for choosing Spectrum Business. We value your business and look forward to serving you with excellence.</p>
        
        <p style="margin-top: 30px;">--<br>Thank you in advance for your time.<br>Have a great day ahead!</p>
        
        <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
        
        <div style="display: flex; align-items: center; gap: 24px;">
          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Spectrum_Business_Logo.svg/1280px-Spectrum_Business_Logo.svg.png" alt="Spectrum Business" width="180">
          <div style="border-left: 2px solid #005a9c; padding-left: 20px; font-size: 14px; color: #555;">
            <p style="margin: 0; font-weight: bold; color: #005a9c; font-size: 16px;">{{salesPerson}}</p>
            <p style="margin: 2px 0;">Customer Support Representative</p>
            <p style="margin: 10px 0 0 0;"><strong>Toll-Free:</strong> (855) 744-2407</p>
            <p style="margin: 0;"><strong>EXT:</strong> 41001</p>
            <p style="margin: 10px 0 0 0;"><a href="https://business.spectrum.com/" style="color: #005a9c; text-decoration: none;">business.spectrum.com/</a></p>
          </div>
        </div>
      </div>
    `,
    placeholders: ['accountNumber', 'securityCode', 'totalDue', 'pastDue', 'location', 'salesPerson']
  },
  {
    name: 'Dedicated Support Reachout',
    subject: 'Spectrum Business: Dedicated Customer Support Team',
    body: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 650px; margin: 0 auto; border: 1px solid #eee; padding: 25px; border-radius: 8px;">
        <p>Hello {{clientName}},</p>
        <p>This is <strong>{{salesPerson}}</strong> from Spectrum Business.</p>
        <p>We are reaching out to you regarding your Spectrum Business services to ensure everything is running smoothly. I was trying to reach you by phone but couldn't get through. Could you please provide the best number to reach you?</p>
        
        <p>If you have any questions or need assistance with your services in the future, please don't hesitate to reply to this email or contact our dedicated customer support team at <strong>+1 (855) 744-3928</strong>. We're here to help you every step of the way.</p>
        <p>Thank you for your prompt attention to this matter.</p>
        
        <p style="margin-top: 30px;">--<br>Thank you in advance for your time.<br>Have a great day ahead!</p>
        
        <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
        
        <div style="display: flex; align-items: center; gap: 24px;">
          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Spectrum_Business_Logo.svg/1280px-Spectrum_Business_Logo.svg.png" alt="Spectrum Business" width="180">
          <div style="border-left: 2px solid #005a9c; padding-left: 20px; font-size: 14px; color: #555;">
            <p style="margin: 0; font-weight: bold; color: #005a9c; font-size: 16px;">{{salesPerson}}</p>
            <p style="margin: 2px 0;">Customer Support Representative</p>
            <p style="margin: 10px 0 0 0;"><strong>Toll-Free:</strong> (855) 744-2407</p>
            <p style="margin: 0;"><strong>EXT:</strong> 103</p>
            <p style="margin: 10px 0 0 0;"><a href="https://business.spectrum.com/" style="color: #005a9c; text-decoration: none;">business.spectrum.com/</a></p>
          </div>
        </div>
      </div>
    `,
    placeholders: ['clientName', 'salesPerson']
  },
  {
    name: 'Installation Reminder',
    subject: 'Spectrum Business: Your Installation Appointment Information',
    body: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 650px; margin: 0 auto; border: 1px solid #eee; padding: 25px; border-radius: 8px;">
        <p>Dear {{clientName}},</p>
        <p>We hope this email finds you well.</p>
        <p>This is a reminder regarding your scheduled installation appointment for <strong>{{scheduledDate}}</strong> at <strong>{{scheduledTime}}</strong>.</p>
        
        <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>For the location:</strong> {{location}}</p>
          <p style="margin: 15px 0 5px 0;">To ensure a smooth and efficient installation experience, we kindly request that you keep the following information handy:</p>
          <p style="margin: 5px 0;"><strong>Your Account Number:</strong> {{accountNumber}}</p>
          <p style="margin: 5px 0;"><strong>Your Order Number:</strong> {{orderNumber}}</p>
        </div>

        <p>Having this information readily available will assist our technician in communicating with you effectively and addressing any questions or concerns you may have during the installation.</p>
        <p>If you have any specific preferences or requirements, please feel free to call at <strong>+1(855) 744-2407</strong>, and we will do our best to accommodate them.</p>
        <p>Thank you for choosing Spectrum, We look forward to serving you better.</p>
        
        <p style="margin-top: 30px;">--<br>Thank you in advance for your time.<br>Have a great day ahead!</p>
        
        <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
        
        <div style="display: flex; align-items: center; gap: 24px;">
          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Spectrum_Business_Logo.svg/1280px-Spectrum_Business_Logo.svg.png" alt="Spectrum Business" width="180">
          <div style="border-left: 2px solid #005a9c; padding-left: 20px; font-size: 14px; color: #555;">
            <p style="margin: 0; font-weight: bold; color: #005a9c; font-size: 16px;">{{salesPerson}}</p>
            <p style="margin: 2px 0;">Customer Support Representative</p>
            <p style="margin: 10px 0 0 0;"><strong>Toll-Free:</strong> (855) 744-2407</p>
            <p style="margin: 0;"><strong>EXT:</strong> {{extension}}</p>
            <p style="margin: 10px 0 0 0;"><a href="https://business.spectrum.com/" style="color: #005a9c; text-decoration: none;">business.spectrum.com/</a></p>
          </div>
        </div>
      </div>
    `,
    placeholders: ['clientName', 'scheduledDate', 'scheduledTime', 'location', 'accountNumber', 'orderNumber', 'salesPerson', 'extension']
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    for (const t of templates) {
      await EmailTemplate.findOneAndUpdate(
        { name: t.name },
        t,
        { upsert: true, new: true }
      );
      console.log(`Template "${t.name}" added/updated`);
    }

    console.log('Templates seeded successfully');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

seed();
