const nodemailer = require("nodemailer");

async function test() {
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: "stgallenexpcl@gmail.com",
      pass: "wewfoqefcpkxrywc" 
    }
  });

  try {
    await transporter.verify();
    console.log("SUCCESS_MAILER");
  } catch (err) {
    console.error("ERROR_MAILER:", err.message);
  }
}
test();
