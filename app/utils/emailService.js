const nodemailer = require("nodemailer");
require("dotenv").config();

const sendEmail = async (to, subject, text, html) => {
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // const mailOptions = {
    //   from: `"Goodify Support" <${process.env.EMAIL_USER}>`,
    //   to: email,
    //   subject: "Reset Your Password",
    //   text: `Hi ${user.firstName},\n\nHere is your password reset link: ${resetLink}\n\nThis link will expire in 1 hour.`,
    //   html: `
    //     <p>Hi <strong>${user.firstName}</strong>,</p>
    //     <p>You have requested to reset your password. Please click the link below to reset it:</p>
    //     <a href="${resetLink}" style="color: #1a73e8; text-decoration: none;">Reset Password</a>
    //     <p><strong>Note:</strong> This link will expire in 1 hour.</p>
    //     <hr>
    //     <p>If you did not request this, please ignore this email or contact support.</p>
    //     <p>Best regards,<br>Goodify Team</p>
    //     `,
    // };

    const mailOptions = {
      from: `"Goodify Support" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${to}`);
  } catch (error) {
    console.error("Error sending email:", error);
    throw new Error("Failed to send email");
  }
};

module.exports = sendEmail;
