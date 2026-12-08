/**
 * Registry of all 11 native Movie & TV scrapers ported from CinemaOS-TV-App.
 */

const movy = require("./movy");
const hdhub = require("./hdhub");
const wing = require("./wing");
const moviebox = require("./moviebox");
const netmovie = require("./netmovie");
const hdhub4u = require("./hdhub4u");
const fourkhdhub = require("./fourkhdhub");
const vegamovies = require("./vegamovies");
const movies4u = require("./movies4u");
const hindmoviez = require("./hindmoviez");
const desiflix = require("./desiflix");

const MOVIE_TV_SCRAPERS = [
  movy,
  hdhub,
  moviebox,
  netmovie,
  wing,
  hdhub4u,
  fourkhdhub,
  vegamovies,
  movies4u,
  hindmoviez,
  desiflix,
];

module.exports = {
  MOVIE_TV_SCRAPERS,
};
