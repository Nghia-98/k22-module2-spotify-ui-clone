import "./styles/main.css";
import { mountHeader } from "./components/header";

mountHeader(document.querySelector("#header"));

document.querySelector("#main-view").innerHTML =
  `<h1 class="page-title">Spotify clone</h1>`;
