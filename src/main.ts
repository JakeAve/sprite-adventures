import "./styles/tokens.css";
import "./styles/dialog.css";
import { mount } from "svelte";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });
