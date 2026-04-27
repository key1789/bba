import { Builder, By, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:4173/login';
const options = new chrome.Options().addArguments('--headless=new', '--disable-gpu');

const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();

try {
  await driver.get(baseUrl);
  await driver.wait(until.elementLocated(By.xpath("//*[contains(text(),'BBA HR v2')]")), 10000);
  console.log('Selenium smoke test passed: login page loaded.');
} finally {
  await driver.quit();
}
