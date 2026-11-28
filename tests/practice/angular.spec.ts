import { test, expect } from "../../fixtures";
import testData from "../../config/testData";
import { TAG } from "../../config/tags";

const angular = testData.angularForm;

test("Verify submission of form", { tag: [TAG.regression, TAG.ui] }, async ({ angularFormPage }) => {
  await angularFormPage.open();
  await angularFormPage.submitForm({
    name: angular.form.name,
    email: angular.form.email,
    password: angular.form.password,
    gender: angular.form.gender,
    birthday: angular.form.birthday,
  });

  await expect(angularFormPage.successAlert).toHaveText(
    /Success! The Form has been submitted successfully!./,
  );
});
