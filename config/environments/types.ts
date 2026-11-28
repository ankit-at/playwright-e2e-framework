/**
 * Shape of one environment's NON-secret configuration: URLs and test data.
 * Secrets (logins) never live here; they come from the process environment
 * and are validated in config/env.ts.
 */
export type EnvironmentConfig = {
  eventhub: {
    baseURL: string;
    apiURL: string;
    personas: {
      yahoo: { name: string; phone: string };
      gmail: { name: string; phone: string };
    };
  };
  client: {
    baseURL: string;
    apiBaseURL: string;
    productName: string;
    country: string;
    invalid: { email: string; password: string; errorMessage: string };
  };
  protocommerce: {
    baseURL: string;
    dashboardTitle: string;
    invalid: { username: string; password: string; errorMessage: string };
  };
  automationPractice: { baseURL: string };
  datepicker: {
    baseURL: string;
    date: { day: string; month: string; year: string };
  };
  angularForm: {
    baseURL: string;
    successMessage: string;
    form: { name: string; gender: string; birthday: string };
  };
  uploadDownload: { baseURL: string };
};
