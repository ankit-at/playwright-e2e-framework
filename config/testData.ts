//
// Central test data: the single object specs, page objects and API clients read.
// It merges the selected environment's non-secret config (config/environments)
// with the login secrets from the process environment (config/env.ts), and is
// frozen so no test can change shared data by accident.
//
import { environment as e, secrets as s } from "./env";

/** Recursively freeze a plain-object tree. */
function deepFreeze<T>(obj: T): Readonly<T> {
  for (const value of Object.values(obj as object)) {
    if (value && typeof value === "object") deepFreeze(value);
  }
  return Object.freeze(obj);
}

const testData = deepFreeze({
  // EventHub (https://eventhub.rahulshettyacademy.com)
  eventhub: {
    baseURL: e.eventhub.baseURL,
    apiURL: e.eventhub.apiURL,
    credentials: { email: s.RSA_EMAIL, password: s.RSA_PASSWORD },
    // Booking personas: non-secret fields from config, logins from env.
    personas: {
      yahoo: { ...e.eventhub.personas.yahoo, email: s.YAHOO_EMAIL, password: s.YAHOO_PASSWORD },
      gmail: { ...e.eventhub.personas.gmail, email: s.GMAIL_EMAIL, password: s.GMAIL_PASSWORD },
    },
  },

  // RSA client e-commerce (https://rahulshettyacademy.com/client/)
  client: {
    ...e.client,
    credentials: { email: s.RSA_EMAIL, password: s.RSA_PASSWORD },
  },

  // Host of the standalone practice pages (protocommerce + practice projects)
  practiceSitesURL: e.practiceSitesURL,

  // ProtoCommerce loginpagePractise
  protocommerce: {
    ...e.protocommerce,
    credentials: { username: s.PROTO_USER, password: s.PROTO_PASS },
  },

  datepicker: e.datepicker,

  // Angular practice form: uses the same rahulshettyacademy login
  angularForm: {
    ...e.angularForm,
    form: { ...e.angularForm.form, email: s.RSA_EMAIL, password: s.RSA_PASSWORD },
  },
});

export default testData;
