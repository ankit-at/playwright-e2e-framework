import type { EnvironmentConfig } from "./types";

/**
 * The live rahulshettyacademy practice sites. They have a single deployment,
 * so this is the only environment today. To add another one (staging, prod…),
 * create a file like this and register it in ./index.ts.
 */
export const qa: EnvironmentConfig = {
  eventhub: {
    baseURL: "https://eventhub.rahulshettyacademy.com",
    // The live API is on the api. subdomain, NOT same-origin:
    // https://eventhub.../api returns 404; the working host is api.eventhub.../api.
    apiURL: "https://api.eventhub.rahulshettyacademy.com/api",
    personas: {
      yahoo: { name: "Yahoo User", phone: "9876500011" },
      gmail: { name: "Gmail User", phone: "9876500022" },
    },
  },
  client: {
    baseURL: "https://rahulshettyacademy.com/client/",
    // The REST API is served from the site root (…/api/ecom/…).
    apiBaseURL: "https://rahulshettyacademy.com",
    productName: "ADIDAS ORIGINAL",
    country: "India",
    invalid: {
      email: "incorrect_username@gmail.com",
      password: "learning",
      errorMessage: "Incorrect email or password.",
    },
  },
  protocommerce: {
    baseURL: "https://rahulshettyacademy.com/loginpagePractise",
    dashboardTitle: "ProtoCommerce",
    invalid: {
      username: "incorrect_username",
      password: "learning",
      errorMessage: "Incorrect username/password.",
    },
  },
  automationPractice: { baseURL: "https://rahulshettyacademy.com/AutomationPractice/" },
  datepicker: {
    baseURL: "https://rahulshettyacademy.com/seleniumPractise/#/offers",
    date: { day: "25", month: "December", year: "2026" },
  },
  angularForm: {
    baseURL: "https://rahulshettyacademy.com/angularpractice/",
    successMessage: "Success! The Form has been submitted successfully!.",
    form: { name: "Ankit", gender: "Female", birthday: "1990-01-01" },
  },
  uploadDownload: { baseURL: "https://rahulshettyacademy.com/upload-download-test/index.html" },
};
