import "./styles/main.css";
import { mountHeader } from "./components/header";
import { startRouter } from "./router";
import homePage from "./pages/home.page";
import notFoundPage from "./pages/not-found.page";

mountHeader(document.querySelector("#header"));

// Danh sách trang. Các trang chi tiết (playlist, artist, album, track) sẽ thêm vào đây.
const routes = [homePage];

startRouter(document.querySelector("#main-view"), routes, notFoundPage);
