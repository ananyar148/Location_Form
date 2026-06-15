import nodemailer from "nodemailer";

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, email, latitude, longitude, address, inputMode } = body;

    // --- Required field validation (location is optional) ---
    if (!name || !email) {
      return Response.json(
        { success: false, message: "Name and email are required." },
        { status: 400 }
      );
    }

    if (!isValidEmail(email)) {
      return Response.json(
        { success: false, message: "Invalid email address." },
        { status: 400 }
      );
    }

    // --- Build SMTP transporter ---
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        type: "login",
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const submittedAt = new Date().toUTCString();
    const hasLocation = latitude != null && longitude != null;

    // --- Build location rows depending on input mode ---
    //
    // inputMode "address"     → user typed an address → email highlights the coordinates
    // inputMode "coordinates" → user typed lat/lng    → email highlights the resolved address
    // no location             → show "Not provided"

    let locationRows = "";

    if (!hasLocation) {
      locationRows = `
        <tr>
          <td style="padding:10px 0;color:#64748b;font-weight:600;width:160px;">Location</td>
          <td style="padding:10px 0;color:#94a3b8;font-style:italic;">Not provided</td>
        </tr>`;
    } else if (inputMode === "coordinates") {
      // User entered coordinates — lead with the coordinates, follow with resolved address
      locationRows = `
        <tr>
          <td style="padding:10px 0;color:#64748b;font-weight:600;width:160px;">Latitude</td>
          <td style="padding:10px 0;color:#1e293b;font-family:monospace;">${latitude.toFixed(6)}</td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#64748b;font-weight:600;">Longitude</td>
          <td style="padding:10px 0;color:#1e293b;font-family:monospace;">${longitude.toFixed(6)}</td>
        </tr>
        ${address ? `
        <tr>
          <td style="padding:10px 0;color:#64748b;font-weight:600;">Resolved Address</td>
          <td style="padding:10px 0;color:#1e293b;">${address}</td>
        </tr>` : ""}`;
    } else {
      // inputMode "address" — user searched an address → lead with address, follow with coordinates
      locationRows = `
        ${address ? `
        <tr>
          <td style="padding:10px 0;color:#64748b;font-weight:600;width:160px;">Address</td>
          <td style="padding:10px 0;color:#1e293b;">${address}</td>
        </tr>` : ""}
        <tr>
          <td style="padding:10px 0;color:#64748b;font-weight:600;">Latitude</td>
          <td style="padding:10px 0;color:#1e293b;font-family:monospace;">${latitude.toFixed(6)}</td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#64748b;font-weight:600;">Longitude</td>
          <td style="padding:10px 0;color:#1e293b;font-family:monospace;">${longitude.toFixed(6)}</td>
        </tr>`;
    }

    // --- HTML email ---
    const emailHtml = `
      <div style="font-family:sans-serif;max-width:540px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:12px;">
        <h2 style="color:#1e293b;margin-bottom:24px;">📍 Location Form Submission</h2>
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:10px 0;color:#64748b;font-weight:600;width:160px;">Name</td>
            <td style="padding:10px 0;color:#1e293b;">${name}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;color:#64748b;font-weight:600;">Email</td>
            <td style="padding:10px 0;color:#1e293b;">${email}</td>
          </tr>
          ${locationRows}
          <tr>
            <td style="padding:10px 0;color:#64748b;font-weight:600;">Submitted At</td>
            <td style="padding:10px 0;color:#1e293b;">${submittedAt}</td>
          </tr>
        </table>
      </div>
    `;

    await transporter.sendMail({
      from: `"Location Form" <${process.env.FROM_EMAIL}>`,
      to: email,
      subject: "Your Location Form Submission",
      html: emailHtml,
    });

    return Response.json(
      { success: true, message: "Email sent successfully!" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Send email error:", error);

    if (error.code === "ECONNREFUSED" || error.code === "EAUTH") {
      return Response.json(
        { success: false, message: "Failed to connect to the mail server. Check your SMTP settings." },
        { status: 502 }
      );
    }

    return Response.json(
      { success: false, message: "Unexpected server error. Please try again." },
      { status: 500 }
    );
  }
}
