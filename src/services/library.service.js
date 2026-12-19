import { request } from './http';

const ENDPOINTS = {
  myPlaylists: '/me/playlists',
  savedPlaylists: '/me/playlists/followed',
  likedAlbums: '/me/albums/liked',
  followedArtists: '/me/following',
};

// Mỗi lần lấy tối đa bấy nhiêu item (API cho phép tối đa 50)
const LIMIT = 50;

// Cả 4 API đều cần đăng nhập (auth: true).
// Mỗi item của thư viện được đổi về cùng 1 dạng để Sidebar dễ vẽ, lọc, sắp xếp:
//   { type, id, name, image, owner, creator, addedAt, isMine, href }
//   type: "playlist" | "artist" | "album"
//   owner: người sở hữu để hiển thị (nghệ sĩ không có)
//   creator: dùng để sắp xếp theo "Creator" (nghệ sĩ thì lấy chính tên nghệ sĩ)
//   addedAt: thời điểm thêm vào thư viện, dùng để sắp xếp "Recently added"
//   isMine: playlist do chính mình tạo

const toPlaylistItem = (playlist, isMine, addedAt) => {
  const owner = playlist.user_display_name || playlist.user_username || '';
  return {
    type: 'playlist',
    id: playlist.id,
    name: playlist.name,
    image: playlist.image_url,
    owner: owner,
    creator: owner,
    addedAt: addedAt,
    isMine: isMine,
    href: `/playlist/${playlist.id}`,
  };
};

const toAlbumItem = (album) => {
  return {
    type: 'album',
    id: album.id,
    name: album.title,
    image: album.cover_image_url,
    owner: album.artist_name || '',
    creator: album.artist_name || '',
    addedAt: album.saved_at,
    isMine: false,
    href: `/album/${album.id}`,
  };
};

const toArtistItem = (artist) => {
  return {
    type: 'artist',
    id: artist.id,
    name: artist.name,
    image: artist.image_url,
    owner: '',
    creator: artist.name,
    addedAt: artist.followed_at,
    isMine: false,
    href: `/artist/${artist.id}`,
  };
};

// Lấy cả 4 loại cùng lúc rồi gộp thành 1 mảng
export const getLibrary = async () => {
  const query = `?limit=${LIMIT}&offset=0`;

  const results = await Promise.all([
    request(ENDPOINTS.myPlaylists + query, { auth: true }),
    request(ENDPOINTS.savedPlaylists + query, { auth: true }),
    request(ENDPOINTS.likedAlbums + query, { auth: true }),
    request(ENDPOINTS.followedArtists + query, { auth: true }),
  ]);

  // Playlist do mình tạo không có saved_at, nên lấy thời điểm tạo
  const myPlaylists = results[0].playlists.map((playlist) =>
    toPlaylistItem(playlist, true, playlist.created_at)
  );
  const savedPlaylists = results[1].playlists.map((playlist) =>
    toPlaylistItem(playlist, false, playlist.saved_at)
  );
  const albums = results[2].albums.map((album) => toAlbumItem(album));
  const artists = results[3].artists.map((artist) => toArtistItem(artist));

  return [...myPlaylists, ...savedPlaylists, ...albums, ...artists];
};
