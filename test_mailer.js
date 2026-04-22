const nodemailer = require("nodemailer");

async function test() {
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      // NOTE: Using the raw string WITHOUT the hidden character
      user: "stgallenexpcl@gmail.com",
      pass: "ynfjalvhwadysoukq" 
    }
  });

  try {
    await transporter.verify();
    console.log("Success!");
  } catch (err) {
    console.error("Error:", err.message);
  }
}
test();
