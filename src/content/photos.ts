// The photographs on the page: file, alt text, focal point, average colour and credit. Sample content, like the stories.
import type { Photo } from "./types";

import leadSkyline from "./photos/lead-skyline.jpg";
import centralBank from "./photos/central-bank.jpg";
import chips from "./photos/chips.jpg";
import oil from "./photos/oil.jpg";
import mumbai from "./photos/mumbai.jpg";
import grid from "./photos/grid.jpg";
import lithium from "./photos/lithium.jpg";
import glacier from "./photos/glacier.jpg";
import wind from "./photos/wind.jpg";
import tokyo from "./photos/tokyo.jpg";
import gold from "./photos/gold.jpg";
import airliner from "./photos/airliner.jpg";
import steel from "./photos/steel.jpg";
import containerShip from "./photos/container-ship.jpg";
import ev from "./photos/ev.jpg";
import capitol from "./photos/capitol.jpg";
import housing from "./photos/housing.jpg";
import wheat from "./photos/wheat.jpg";
import marketProduce from "./photos/market-produce.jpg";
import dossier from "./photos/dossier.jpg";
import dataCenter from "./photos/data-center.jpg";
import robots from "./photos/robots.jpg";
import rocket from "./photos/rocket.jpg";
import port from "./photos/port.jpg";
import exchange from "./photos/exchange.jpg";
import singapore from "./photos/singapore.jpg";
import cash from "./photos/cash.jpg";
import copperMine from "./photos/copper-mine.jpg";
import opStaircase from "./photos/op-staircase.jpg";
import opLighthouse from "./photos/op-lighthouse.jpg";
import opLibrary from "./photos/op-library.jpg";
import opClockwork from "./photos/op-clockwork.jpg";

export const photos = {
  leadSkyline: {
    id: "lead-skyline",
    image: leadSkyline,
    alt: "Hong Kong's skyscrapers and Victoria Harbour glowing at night, seen from Victoria Peak under a hazy blue sky.",
    focal: [48, 36],
    color: "#5e5859",
    credit: {
      artist: "Benh LIEU SONG (Flickr)",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Hong_Kong_Harbour_Night_2019-06-11.jpg",
      title: "Hong Kong Harbour Night 2019-06-11",
      changes: "Cropped.",
    },
  },
  centralBank: {
    id: "central-bank",
    image: centralBank,
    alt: "The pale stone Bank of England building in London under a clear blue sky, with red buses passing at street level.",
    focal: [52, 50],
    color: "#778a9d",
    credit: {
      artist: "Diliff",
      licence: "CC BY-SA 3.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
      source: "https://commons.wikimedia.org/wiki/File:Bank_of_England_Building,_London,_UK_-_Diliff.jpg",
      title: "Bank of England Building, London, UK - Diliff",
      changes: "Cropped.",
    },
  },
  chips: {
    id: "chips",
    image: chips,
    alt: "Close-up of a silicon wafer whose grid of chips shimmers in bands of red, green and violet light.",
    focal: [50, 52],
    color: "#3c352f",
    credit: {
      artist: "Rob Bulmahn",
      licence: "CC BY 2.0",
      licenceUrl: "https://creativecommons.org/licenses/by/2.0",
      source: "https://commons.wikimedia.org/wiki/File:5C2A5953R_-_49913961083_%E2%80%93_Silicon_Wafer_20200519.jpg",
      title: "5C2A5953R - 49913961083 – Silicon Wafer 20200519",
      changes: "Cropped.",
    },
  },
  oil: {
    id: "oil",
    image: oil,
    alt: "An offshore oil platform with a tall flare boom stands in a deep blue sea, flanked by two small support vessels.",
    focal: [52, 64],
    color: "#4e7b9a",
    credit: {
      artist: "Divulgação Petrobras / ABr",
      licence: "CC BY 3.0 br",
      licenceUrl: "https://creativecommons.org/licenses/by/3.0/br/deed.en",
      source: "https://commons.wikimedia.org/wiki/File:Oil_platform_P-51_(Brazil).jpg",
      title: "Oil platform P-51 (Brazil)",
      changes: "Cropped.",
    },
  },
  mumbai: {
    id: "mumbai",
    image: mumbai,
    alt: "The red-domed Taj Mahal Palace hotel and the Gateway of India seen across the harbour in Mumbai, with ferries moored in front.",
    focal: [38, 47],
    color: "#91999d",
    credit: {
      artist: "iMahesh",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Panoramic_view_of_Taj_Palace_Hotel_and_Taj_Tower_with_the_iconic_Gateway_of_India_in_the_background.jpg",
      title: "Panoramic view of Taj Palace Hotel and Taj Tower with the iconic Gateway of India in the background",
      changes: "Cropped.",
    },
  },
  grid: {
    id: "grid",
    image: grid,
    alt: "A cluster of high-voltage electricity pylons and power lines above a green field under a pale blue sky.",
    focal: [58, 50],
    color: "#9eadb5",
    credit: {
      artist: "Simon Koopmann",
      licence: "CC BY-SA 3.0 de",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0/de/deed.en",
      source: "https://commons.wikimedia.org/wiki/File:Raitersaich_SK_DSC_0028.jpg",
      title: "Raitersaich SK DSC 0028",
      changes: "Cropped.",
    },
  },
  lithium: {
    id: "lithium",
    image: lithium,
    alt: "An orange mountain at sunrise mirrored in the shallow water of a pale salt flat under a clear sky.",
    focal: [49, 50],
    color: "#a3a3aa",
    credit: {
      artist: "Diego Delso",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Salar_de_Uyuni,_Bolivia,_2016-02-04,_DD_10-12_HDR.JPG",
      title: "Salar de Uyuni, Bolivia, 2016-02-04, DD 10-12 HDR",
      changes: "Cropped.",
    },
  },
  glacier: {
    id: "glacier",
    image: glacier,
    alt: "An iceberg in still Arctic water with its turquoise underside visible beneath the dark blue surface.",
    focal: [52, 40],
    color: "#566972",
    credit: {
      artist: "AWeith",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Iceberg_in_the_Arctic_with_its_underside_exposed.jpg",
      title: "Iceberg in the Arctic with its underside exposed",
      changes: "Cropped.",
    },
  },
  wind: {
    id: "wind",
    image: wind,
    alt: "Offshore wind turbines standing in a calm, misty blue sea with their reflections on the water.",
    focal: [41, 52],
    color: "#6384a4",
    credit: {
      artist: "Original: Andy Dingley; Edit: Muhammad",
      licence: "CC BY-SA 3.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
      source: "https://commons.wikimedia.org/wiki/File:Barrow_Offshore_wind_turbines_NR.jpg",
      title: "Barrow Offshore wind turbines NR",
      changes: "Cropped.",
    },
  },
  tokyo: {
    id: "tokyo",
    image: tokyo,
    alt: "Tokyo Tower glowing orange among dark skyscrapers and city lights at night.",
    focal: [50, 42],
    color: "#32444a",
    credit: {
      artist: "David Kernan",
      licence: "CC BY 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Tokyo_Tower,_Minato_City.jpg",
      title: "Tokyo Tower, Minato City",
      changes: "Cropped.",
    },
  },
  gold: {
    id: "gold",
    image: gold,
    alt: "Rows of stamped gold bullion bars stretching into a dark, softly blurred background.",
    focal: [50, 60],
    color: "#614e22",
    credit: {
      artist: "Chepry (Andrzej Barabasz)",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:400-oz-Gold-Bars-AB-01.jpg",
      title: "400-oz-Gold-Bars-AB-01",
      changes: "Cropped.",
    },
  },
  airliner: {
    id: "airliner",
    image: airliner,
    alt: "A jumbo jet in silhouette on final approach passes just above the setting sun in a deep orange sky.",
    focal: [47, 31],
    color: "#632d04",
    credit: {
      artist: "N509FZ",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:B-2480_approaching_PEK_36R_at_sunset_(20201112164521).jpg",
      title: "B-2480 approaching PEK 36R at sunset (20201112164521)",
      changes: "Cropped.",
    },
  },
  steel: {
    id: "steel",
    image: steel,
    alt: "Molten metal pours from a furnace into a ladle in a dark foundry, throwing sparks past two silhouetted workers.",
    focal: [46, 50],
    color: "#512307",
    credit: {
      artist: "Goodwin Steel Casting",
      licence: "CC BY-SA 2.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
      source: "https://commons.wikimedia.org/wiki/File:Transferring_molten_metal_from_the_furnace_to_the_ladle.jpg",
      title: "Transferring molten metal from the furnace to the ladle",
      changes: "Cropped.",
    },
  },
  containerShip: {
    id: "container-ship",
    image: containerShip,
    alt: "A container ship crosses deep blue water beneath ochre cliffs, with a small white lighthouse in the foreground.",
    focal: [47, 34],
    color: "#456d8a",
    credit: {
      artist: "Frank Schulenburg",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Mile_Rocks_Light_with_Container_ship_Sealand_Balboa_outside_the_Golden_Gate.jpg",
      title: "Mile Rocks Light with Container ship Sealand Balboa outside the Golden Gate",
      changes: "Cropped.",
    },
  },
  ev: {
    id: "ev",
    image: ev,
    alt: "A long row of new white and black electric cars parked on a harbour quay above dark blue water.",
    focal: [50, 58],
    color: "#92a9be",
    credit: {
      artist: "Dietmar Rabich",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Bremerhaven,_%C3%9Cberseehafen,_Kaiserhafen_--_2024_--_2256.jpg",
      title: "Bremerhaven, Überseehafen, Kaiserhafen -- 2024 -- 2256",
      changes: "Cropped.",
    },
  },
  capitol: {
    id: "capitol",
    image: capitol,
    alt: "The United States Capitol at dusk, its white dome and facade lit against a deep blue sky above an empty plaza.",
    focal: [50, 40],
    color: "#323e5b",
    credit: {
      artist: "Martin Falbisoner",
      licence: "CC BY-SA 3.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
      source: "https://commons.wikimedia.org/wiki/File:Capitol_at_Dusk_2.jpg",
      title: "Capitol at Dusk 2",
      changes: "Cropped.",
    },
  },
  housing: {
    id: "housing",
    image: housing,
    alt: "A close view of an apartment tower facade, white angular window frames stepping diagonally across dark windows in a repeating pattern.",
    focal: [50, 50],
    color: "#686969",
    credit: {
      artist: "Martin Falbisoner",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Friends_Towers,_Munich,_June_2019.jpg",
      title: "Friends Towers, Munich, June 2019",
      changes: "Cropped.",
    },
  },
  wheat: {
    id: "wheat",
    image: wheat,
    alt: "A combine harvester seen from directly above cutting a strip through a ripe grain field.",
    focal: [42, 43],
    color: "#847051",
    credit: {
      artist: "Деан Лазаревски",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:%D0%9A%D0%BE%D0%BC%D0%B1%D0%B0%D1%98%D0%BD_%D0%BA%D0%B0%D1%98_%D0%91%D0%B0%D1%80%D0%B0%D0%BA%D0%BE%D0%B2%D0%BE.jpg",
      title: "Комбајн кај Бараково",
      changes: "Cropped.",
    },
  },
  marketProduce: {
    id: "market-produce",
    image: marketProduce,
    alt: "A market stall packed edge to edge with pyramids of brightly coloured fruit and small price tags.",
    focal: [50, 50],
    color: "#8b7c4f",
    credit: {
      artist: "Wilfredo Rodríguez (Wilfredor)",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Municipal_Market_of_S%C3%A3o_Paulo_city.jpg",
      title: "Municipal Market of São Paulo city",
      changes: "Cropped.",
    },
  },
  dossier: {
    id: "dossier",
    image: dossier,
    alt: "Skyscraper tops rise out of a sea of fog over Dubai at sunrise, with the sun low on an orange horizon.",
    focal: [42, 46],
    color: "#7e818c",
    credit: {
      artist: "Mohanan Oruvayalil",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Al_Habtoor_City_-_Noora_Tower.jpg",
      title: "Al Habtoor City - Noora Tower",
      changes: "Cropped.",
    },
  },
  dataCenter: {
    id: "data-center",
    image: dataCenter,
    alt: "A long aisle between two rows of black server racks with blue angular panels, receding to a vanishing point under a blue-lit ceiling.",
    focal: [50, 42],
    color: "#3e435f",
    credit: {
      artist: "U.S. Department of Energy from United States",
      licence: "Public domain",
      licenceUrl: "",
      source: "https://commons.wikimedia.org/wiki/File:Sierra_Supercomputer_(48002385338).jpg",
      title: "Sierra Supercomputer (48002385338)",
      changes: "Cropped.",
    },
  },
  robots: {
    id: "robots",
    image: robots,
    alt: "A red robotic arm lowers a part onto a bare car body on a bright white factory floor.",
    focal: [54, 50],
    color: "#807776",
    credit: {
      artist: "Steve Jurvetson",
      licence: "CC BY 2.0",
      licenceUrl: "https://creativecommons.org/licenses/by/2.0",
      source: "https://commons.wikimedia.org/wiki/File:Tesla_auto_bots.jpg",
      title: "Tesla auto bots",
      changes: "Cropped.",
    },
  },
  rocket: {
    id: "rocket",
    image: rocket,
    alt: "A white rocket rises on a column of flame above its launch tower, with white exhaust clouds spreading below and blue ocean behind.",
    focal: [71, 32],
    color: "#455e70",
    credit: {
      artist: "SpaceX",
      licence: "CC0",
      licenceUrl: "http://creativecommons.org/publicdomain/zero/1.0/deed.en",
      source: "https://commons.wikimedia.org/wiki/File:SES-10_Launch_-_world%27s_first_reflight_of_an_orbital_class_rocket_(33361035200).jpg",
      title: "SES-10 Launch - world's first reflight of an orbital class rocket (33361035200)",
      changes: "Cropped.",
    },
  },
  port: {
    id: "port",
    image: port,
    alt: "A line of container cranes and stacked shipping containers on the horizon under a lilac twilight sky, with dry grassland in front.",
    focal: [45, 62],
    color: "#716b7e",
    credit: {
      artist: "Trougnouf",
      licence: "CC BY 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Container_cranes_at_the_MPET-_MSC_PSA_European_Terminal_in_Port_of_Antwerp_(Kieldrecht,_Belgium)_during_the_sunset_civil_twilight_(DSCF3904).jpg",
      title: "Container cranes at the MPET- MSC PSA European Terminal in Port of Antwerp (Kieldrecht, Belgium) during the sunset civil twilight (DSCF3904)",
      changes: "Cropped.",
    },
  },
  exchange: {
    id: "exchange",
    image: exchange,
    alt: "Two silhouetted passers-by stand before a glowing blue electronic board showing world stock indices at night.",
    focal: [47, 47],
    color: "#131724",
    credit: {
      artist: "Kondo Atsushi",
      licence: "CC BY-SA 2.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
      source: "https://commons.wikimedia.org/wiki/File:Shinko_Securities%27s_electronic_stock_board_nearby_Yaesu_side_of_Tokyo_Station_in_March_2009.jpg",
      title: "Shinko Securities's electronic stock board nearby Yaesu side of Tokyo Station in March 2009",
      changes: "Cropped.",
    },
  },
  singapore: {
    id: "singapore",
    image: singapore,
    alt: "The lotus-shaped ArtScience Museum on Singapore's Marina Bay with the financial district's towers behind.",
    focal: [48, 43],
    color: "#878c8c",
    credit: {
      artist: "Basile Morin",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:ArtScience_Museum,_Marina_Bay_Sands,_Singapore.jpg",
      title: "ArtScience Museum, Marina Bay Sands, Singapore",
      changes: "Cropped.",
    },
  },
  cash: {
    id: "cash",
    image: cash,
    alt: "An extreme close-up of the engraved eyes on a US five-dollar bill, showing fine printed lines on pink-tinted paper.",
    focal: [49, 50],
    color: "#a79691",
    credit: {
      artist: "LASZLO ILYES from Cleveland, Ohio, USA",
      licence: "CC BY 2.0",
      licenceUrl: "https://creativecommons.org/licenses/by/2.0",
      source: "https://commons.wikimedia.org/wiki/File:It%27s_Abe..._Honest_(6763655377).jpg",
      title: "It's Abe... Honest (6763655377)",
      changes: "Cropped.",
    },
  },
  copperMine: {
    id: "copper-mine",
    image: copperMine,
    alt: "Terraced walls of a vast open-pit copper mine curving beneath a clear blue desert sky.",
    focal: [50, 54],
    color: "#85949f",
    credit: {
      artist: "Diego Delso",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Mina_de_Chuquicamata,_Calama,_Chile,_2016-02-01,_DD_110-112_PAN.JPG",
      title: "Mina de Chuquicamata, Calama, Chile, 2016-02-01, DD 110-112 PAN",
      changes: "Cropped.",
    },
  },
  opStaircase: {
    id: "op-staircase",
    image: opStaircase,
    alt: "View straight up a spiral staircase with ornate bronze balustrades curling around an octagonal glass skylight.",
    focal: [50, 50],
    color: "#717171",
    credit: {
      artist: "Wilfredo Rodríguez (Wilfredor)",
      licence: "CC0",
      licenceUrl: "http://creativecommons.org/publicdomain/zero/1.0/deed.en",
      source: "https://commons.wikimedia.org/wiki/File:Spiral_staircase_in_the_Vatican_Museums_from_bottom_02.jpg",
      title: "Spiral staircase in the Vatican Museums from bottom 02",
      changes: "Cropped and converted to black and white.",
    },
  },
  opLighthouse: {
    id: "op-lighthouse",
    image: opLighthouse,
    alt: "Lightning forks from purple storm clouds over a dark sea, with a jetty leading to a small harbour lighthouse.",
    focal: [50, 50],
    color: "#747474",
    credit: {
      artist: "Maxime Raynal from France",
      licence: "CC BY 2.0",
      licenceUrl: "https://creativecommons.org/licenses/by/2.0",
      source: "https://commons.wikimedia.org/wiki/File:Port_and_lighthouse_overnight_storm_with_lightning_in_Port-la-Nouvelle.jpg",
      title: "Port and lighthouse overnight storm with lightning in Port-la-Nouvelle",
      changes: "Cropped and converted to black and white.",
    },
  },
  opLibrary: {
    id: "op-library",
    image: opLibrary,
    alt: "A long symmetrical library hall with a dark barrel-vaulted wooden ceiling, two tiers of old books and rows of marble busts.",
    focal: [50, 50],
    color: "#434343",
    credit: {
      artist: "Diliff",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Long_Room_Interior,_Trinity_College_Dublin,_Ireland_-_Diliff.jpg",
      title: "Long Room Interior, Trinity College Dublin, Ireland - Diliff",
      changes: "Cropped and converted to black and white.",
    },
  },
  opClockwork: {
    id: "op-clockwork",
    image: opClockwork,
    alt: "Close view of a medieval astronomical clock face with gold numerals, a zodiac ring and blue and orange dial plates.",
    focal: [50, 50],
    color: "#626262",
    credit: {
      artist: "Godot13",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      source: "https://commons.wikimedia.org/wiki/File:Czech-2013-Prague-Astronomical_clock_face.jpg",
      title: "Czech-2013-Prague-Astronomical clock face",
      changes: "Cropped and converted to black and white.",
    },
  },
} as const satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof photos;
