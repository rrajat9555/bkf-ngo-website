window.BKF_CONFIG = {
  siteUrl: "https://www.bhartekadamfoundation.org",
  googleSheet: {
    id: "1EQ5yUvVn1PJnBTlAG_scQqEGcwjh3BhZu2zf_JWaEhA",
    tabs: {
      campaigns: "Campaigns",
      donations: "Donations",
      updates: "Campaign Updates"
    },
    // Paste the deployed Web App URL from google-apps-script/crowdfunding.gs here.
    // Example: "https://script.google.com/macros/s/DEPLOYMENT_ID/exec"
    // If left blank, the website shows fallback/public-sheet data.
    appsScriptUrl: "https://script.google.com/macros/s/AKfycbyOG6CGw00eIvHMesfV2Z9k2c8Uvwy905AWza4bCEBp4M9xFg2rOMcY8OB9XvjUnmBS/exec"
  },
  links: {
    volunteerApply: "volunteer-interest-form.html",
    volunteerPortal: "volunteer-portal.html",
    certificateVerification: "certificate-verification.html"
  },
  crowdfunding: {
    refreshMinutes: 5,
    recentDonorsLimit: 12,
    publicStatuses: ["captured", "paid", "successful", "success", "completed", "complete"]
  }
};
