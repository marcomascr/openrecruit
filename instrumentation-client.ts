import { rememberSource } from "./lib/source";

// Runs once per page load, before anyone can move to another page and lose the address they arrived by.
rememberSource();
