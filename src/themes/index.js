import { birthdayTheme } from "./birthday.js";
import { farewellTheme } from "./farewell.js";
import { anniversaryTheme } from "./anniversary.js";
import { babyTheme } from "./baby.js";
import { christmasTheme } from "./christmas.js";
import { newyearTheme } from "./newyear.js";

export const THEMES = {
  birthday: birthdayTheme,
  farewell: farewellTheme,
  anniversary: anniversaryTheme,
  baby: babyTheme,
  christmas: christmasTheme,
  newyear: newyearTheme
};

export const THEME_ORDER = ["birthday", "farewell", "anniversary", "baby", "christmas", "newyear"];
