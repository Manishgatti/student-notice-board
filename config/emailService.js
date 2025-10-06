const nodemailer = require('nodemailer');

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Send new notice notification
const sendNoticeNotification = async (notice, recipientEmail, recipientName) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: recipientEmail,
    subject: `New Notice: ${notice.title}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #667eea;">New Notice Posted</h2>
        <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <h3 style="color: #333;">${notice.title}</h3>
          <p style="color: #666; line-height: 1.6;">${notice.content}</p>
          <p style="color: #999; font-size: 14px;">
            <strong>Category:</strong> ${notice.category}<br>
            <strong>Posted by:</strong> ${notice.postedBy.name}<br>
            <strong>Expires on:</strong> ${new Date(notice.expiryDate).toLocaleDateString()}
          </p>
        </div>
        <p style="color: #666;">
          Visit the <a href="http://localhost:5000/views/dashboard.html" style="color: #667eea;">Notice Board</a> to view all notices.
        </p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${recipientEmail}`);
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

module.exports = { sendNoticeNotification };
