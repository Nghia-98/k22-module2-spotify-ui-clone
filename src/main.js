import './styles/main.css';
import './utils/image-fallback'; // ảnh lỗi thì ẩn icon ảnh hỏng
import { mountHeader } from './components/header';
import { startRouter } from './router';
import homePage from './pages/home.page';
import playlistPage from './pages/playlist.page';
import albumPage from './pages/album.page';
import artistPage from './pages/artist.page';
import notFoundPage from './pages/not-found.page';

mountHeader(document.querySelector('#header'));

// Danh sách trang. Các trang chi tiết (playlist, artist, album, track) sẽ thêm vào đây.
const routes = [homePage, playlistPage, albumPage, artistPage];

startRouter(document.querySelector('#main-view'), routes, notFoundPage);
