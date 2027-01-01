// ==UserScript==
// @name         Aero Bubble
// @namespace    jigglypug
// @version      1.2.0
// @description  An add-on that restyles every Glassware script and the sites they run on in a glossy Frutiger look: lava under glass or an Aqua sea, with bubbles, fish and sound. Optional; turn it off and everything goes back.
// @match        *://*/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_getResourceURL
// @resource     aqua-day-desk-e    https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/aqua-day-desk-e.webp?v=8d1e3f4f
// @resource     aqua-day-desk-d    https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/aqua-day-desk-d.webp?v=2b60d53b
// @resource     aqua-day-phone-e   https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/aqua-day-phone-e.webp?v=a81ac326
// @resource     aqua-day-phone-d   https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/aqua-day-phone-d.webp?v=d15c2385
// @resource     aqua-night-desk-e  https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/aqua-night-desk-e.webp?v=eb9e43d1
// @resource     aqua-night-desk-d  https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/aqua-night-desk-d.webp?v=9eed741a
// @resource     aqua-night-phone-e https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/aqua-night-phone-e.webp?v=e7413371
// @resource     aqua-night-phone-d https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/aqua-night-phone-d.webp?v=3d84bc50
// @resource     lava-day-desk-e    https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/lava-day-desk-e.webp?v=3bc17bcf
// @resource     lava-day-desk-d    https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/lava-day-desk-d.webp?v=415b2838
// @resource     lava-day-phone-e   https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/lava-day-phone-e.webp?v=c21b4615
// @resource     lava-day-phone-d   https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/lava-day-phone-d.webp?v=8e42f3db
// @resource     lava-night-desk-e  https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/lava-night-desk-e.webp?v=7dbff14a
// @resource     lava-night-desk-d  https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/lava-night-desk-d.webp?v=5cf79001
// @resource     lava-night-phone-e https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/lava-night-phone-e.webp?v=a4a4ec44
// @resource     lava-night-phone-d https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/scenes/lava-night-phone-d.webp?v=4ce10ac5
// @resource     bubble             https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/bubble.webp?v=103de4d6
// @resource     butterfly          https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/butterfly.webp?v=523cc1c9
// @resource     caustic            https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/caustic.webp?v=0b7c6475
// @resource     cd                 https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/cd.webp?v=24243975
// @resource     city-sphere        https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/city-sphere.webp?v=2c5c4ce1
// @resource     controller         https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/controller.webp?v=3cf7f175
// @resource     drop-globe         https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/drop-globe.webp?v=ef5c44ca
// @resource     drop               https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/drop.webp?v=8399706a
// @resource     fish-angel         https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/fish-angel.webp?v=a44046f3
// @resource     fish-clown         https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/fish-clown.webp?v=94796147
// @resource     fish-tang          https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/fish-tang.webp?v=4976c9ef
// @resource     fish-trigger       https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/fish-trigger.webp?v=8bc74381
// @resource     fish-yellow        https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/fish-yellow.webp?v=85d3ad04
// @resource     globe              https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/globe.webp?v=7b1f4c63
// @resource     goldfish           https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/goldfish.webp?v=11a08c2a
// @resource     heart-tank         https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/heart-tank.webp?v=ce83c2d3
// @resource     jelly-lamp         https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/jelly-lamp.webp?v=59db466e
// @resource     jelly              https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/jelly.webp?v=32ac3163
// @resource     leaf               https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/leaf.webp?v=61e6996b
// @resource     minidisc           https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/minidisc.webp?v=d9f30f15
// @resource     note               https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/note.webp?v=c87647b4
// @resource     phone              https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/phone.webp?v=f3a3649b
// @resource     player             https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/player.webp?v=b4ac3490
// @resource     star               https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/aero/sprites/star.webp?v=9212abc6
// @run-at       document-idle
// @noframes
// @author       JigglyPug
// @license      MIT
// @icon         https://raw.githubusercontent.com/JigglyPug/glassware/main/assets/icons/aero-bubble.png?v=1
// @homepageURL  https://jigglypug.github.io/glassware/desktop/aero-bubble/
// @supportURL   https://github.com/JigglyPug/glassware/issues
// @updateURL    https://raw.githubusercontent.com/JigglyPug/glassware/main/desktop/aero-bubble/aero-bubble.user.js
// @downloadURL  https://raw.githubusercontent.com/JigglyPug/glassware/main/desktop/aero-bubble/aero-bubble.user.js
// ==/UserScript==

(function () {
    'use strict';

    // The add-on hook (gwAddon, stamped by tools/frame.py): lets an add-on such as Aero Bubble restyle this script's
    // parts. It does nothing until one is installed.
    const ADDON = gwAddon('aero-bubble', {panel: '.panel', head: '.head', icon: '.logo, .icon', title: '.title', tagline: '.sub, .tagline', mode: '.mode', close: '.x',
        context: '.ctx, .siteline', chip: '.chip, .pill', tabs: '.tabs', tab: '.tabs > button',
        selected: '.tabs > .on, .tabs > [aria-selected=true], .seg > .on, .seg > [aria-checked=true], .seg > [aria-selected=true], .seg > [aria-pressed=true]',
        body: '.body, .scroll', section: '.sec', label: '.sec > .label, .lbl', row: '.row', card: '.card, .master', switch: '.sw', segments: '.seg', segment: '.seg > button',
        slider: 'input[type=range]', field: 'input[type=text], input[type=number], input[type=password], input[type=search], textarea', button: '.btn', footer: '.foot, .ft',
        toast: '.toast', menu: '.menu', grip: '.grab'});

    /* ───────────────────────── the app ───────────────────────── */

    // Written by tools/new_script.py from the script's spec. The panel (frame, glass, light and
    // dark, controls) is built from this; the script's own work goes in FEATURES below.
    const APP = {
        "name": "Aero Bubble",
        "slug": "aero-bubble",
        "tagline": "Every Glassware script, under water.",
        "accent": "#2fb8ff",
        "rgb": "47,184,255",
        "on": "#111114",
        "ink": "#1f78a6",
        "inkDark": "#2fb8ff",
        "tabs": [
                "General",
                "Scripts"
        ],
        "master": true,
        "counters": [],
        "sections": [
                {
                        "tab": "General",
                        "title": "Look",
                        "rows": [
                                {
                                        "key": "style",
                                        "type": "choice",
                                        "title": "Style",
                                        "desc": "Lava under glass, or a coral reef full of bubbles",
                                        "options": [
                                                [
                                                        "lava",
                                                        "Frutiger Lava"
                                                ],
                                                [
                                                        "aqua",
                                                        "Aqua underwater"
                                                ]
                                        ],
                                        "default": "lava"
                                },
                                {
                                        "key": "time",
                                        "type": "choice",
                                        "title": "Time of day",
                                        "desc": "Device follows your light or dark setting. Sun follows your sunrise and sunset",
                                        "options": [
                                                [
                                                        "day",
                                                        "Day"
                                                ],
                                                [
                                                        "night",
                                                        "Night"
                                                ],
                                                [
                                                        "auto",
                                                        "Device"
                                                ],
                                                [
                                                        "sun",
                                                        "Sun"
                                                ]
                                        ],
                                        "default": "day"
                                },
                                {
                                        "key": "density",
                                        "type": "choice",
                                        "title": "Decoration",
                                        "desc": "How much floats around the page",
                                        "options": [
                                                [
                                                        "calm",
                                                        "Calm"
                                                ],
                                                [
                                                        "full",
                                                        "Full"
                                                ],
                                                [
                                                        "max",
                                                        "Maximal"
                                                ]
                                        ],
                                        "default": "max"
                                }
                        ]
                },
                {
                        "tab": "General",
                        "title": "Motion",
                        "rows": [
                                {
                                        "key": "speed",
                                        "type": "slider",
                                        "title": "Speed",
                                        "desc": "1 = normal, 2 = twice as fast",
                                        "unit": "×",
                                        "min": 0.5,
                                        "max": 2,
                                        "step": 0.1,
                                        "default": 1
                                },
                                {
                                        "key": "fish",
                                        "type": "toggle",
                                        "title": "Sea life",
                                        "desc": "Fish and jellies drift past",
                                        "default": true
                                },
                                {
                                        "key": "gadgets",
                                        "type": "toggle",
                                        "title": "Gadgets",
                                        "desc": "Glossy music players, phones, controllers, CDs and MiniDiscs float by",
                                        "default": true
                                },
                                {
                                        "key": "caustics",
                                        "type": "toggle",
                                        "title": "Caustic light",
                                        "desc": "Rippling sea light on the scene and the panels",
                                        "default": true
                                },
                                {
                                        "key": "pulse",
                                        "type": "toggle",
                                        "title": "Music pulse",
                                        "desc": "Bubbles and panel rims pulse with the song on YouTube Music",
                                        "default": true
                                },
                                {
                                        "key": "splash",
                                        "type": "toggle",
                                        "title": "Splashes",
                                        "desc": "Water splashes when you click a control",
                                        "default": true
                                }
                        ]
                },
                {
                        "tab": "General",
                        "title": "Sound",
                        "rows": [
                                {
                                        "key": "sound",
                                        "type": "toggle",
                                        "title": "Sounds",
                                        "desc": "Soft bubble and glass sounds when you use a control",
                                        "default": true
                                },
                                {
                                        "key": "volume",
                                        "type": "slider",
                                        "title": "Volume",
                                        "desc": "Loudness of the sounds",
                                        "unit": "%",
                                        "min": 0,
                                        "max": 100,
                                        "step": 5,
                                        "default": 40
                                }
                        ]
                },
                {
                        "tab": "Scripts",
                        "title": "Sites",
                        "rows": [
                                {
                                        "key": "site",
                                        "type": "toggle",
                                        "title": "Restyle the site",
                                        "desc": "YouTube, YouTube Music, Reddit, Discord and AniList. When off, only the script panels change",
                                        "default": true
                                }
                        ]
                }
        ]
    };
    const ICON_SRC = 'data:image/webp;base64,UklGRpAMAABXRUJQVlA4WAoAAAAQAAAAXwAAXwAAQUxQSBECAAABh+SokSRHUlQb7X/5o7V3DCIiXVEK8UdQgU4hptrQIVS5LXUukhgkUSuHRVCuwArxnlDQRpJyjP/+HbOBiP5PAOOiLMXSXKK/6JjYAoO2JEmKJMk8qrl7mflpZd/o/z9kj2GYubky/RjjGCQiJoAIRXR7AxY3n9x/eLvbITqIn9r8nK6z1fJyOt+/vGrdLtdtqdUOUEQT83uvHj6ZkOHieO9k/3zZNCEhJKRO6b17+QKsX5tBwGxjd7Or5lsOQOXW/ddUiRwrweWnow4CHAYGE0qIPO1gMmxk7KhWTKAhV5txD3DttjGbIjKORXGp3ebkApOxuZivXQbrvUrOwZ2hJH2+0Tgn4AYlFl9gkpb7arnxUaQFGs1XT6/IW+7NVg/kvLBW83siczXTO2Qu9U+7qWGpyQ2VyK6Tnjq5iT7pK730ld4/wJ3e/75Vev8A9+891+yYZde2OLc6Jfn8yhXKbT27xKkdH52lZg4uj8hcV/tXR7NwWmZ7uz3YILPdC5/vTuWkHBsf9tvl1odpVX9yxCqa0Q2S1r1+sGqiNxrjyEdcv1U6tBE0TQWUjBmOShMUSfJqekdGibgytyVRJeE6H076slEOdnC5ACQscGUtNOpJMujXZsHGxyedCoiKsWultPNZjT4ZTrf33h9FqcZQAddSQqyW8+nJjfGNXr9BP5l+FtdS2/Xpwf7WWU9trQYAAFZQOCBYCgAAsCkAnQEqYABgAD4pEodDIaEJlJLCDAFCUAUgLgaj+0nXf7T8ZvaL5l7gvt3GvNXnv9GHmAc6bzAect6Dv9P6gH+V6hn0APLn9k/9s/269sbQ6ZJ2lXh75n/fsw6xV+KP2P9o47+AF+Lfz/Gxf6zjz03PyX2APyj/rfTc/5/9D6FfnX/m/4/4CP5n/XP9v2NPRgDT/9e+LT7y4oPiuLYnpe0Xu+C2zKYLndtA7deSKv8NN/PcCUR3Ej7mkNTNp5KBAnmF4rqQ1UlG8cUsErKYUJtP08gsKDnwXEiWepEJsi+6suAqXl1cOXOc/eWIAvY8plhIVIw5e2a1OUOIdqLOtEbmDS+Agx0BXnl1iYC5nctRbdc1LaYs3M6arl3qrZ2ih3gLqdH5xwXG85qvBm3dgbESw9mvquZoUgU8zpqCpfKJRnQaTzQ6pQvgcIiVX7cI1J9LP/xgAP7uDbIkbw3qj2O9i965Wvxb4th/z2QMAUN2tAD9hMd7UwqouWp7vF+ND10GGlOGZ/f4GziSdUXZx3yQ0WqjBlTVQT6ROFYR/7Dp6Si573lRmeOra2iSttsCQS27u/+H7/Lnj2lP5McqeZm0t7Ph2xp+e/ln7WS66t+RkRmKI5gLomQaJuTGnt18Bgfs1Y7hWs9b0MeKMBv8kgy1hZtilCCsdQ/W/TrEWDXgPleU2X9Z2HJlzz731OPP/zcLtGuG6D71Vh3O1nPv/5JzffucD9KCjpPZ6WEyregB6h/+Hknx/7BPordyPFNm8hkDlcJleZ6FS3+bxXyuHC8iZlLC5gKD7BrLayabS5TTne0xjhKpfn7l6VKDp3TCQothJB8NBiF1uuZar8Pu+RKCBGwIvLhhsNnzgmKf06EB0ryAz5O4xI/Un1CqIGWifhdjYGrG62HrJJD9+Lv9vf2b78Z0bygkXaLRUzBI+/m/q6uC0MJIVHR3UV+bTLZQzVj3LT0V5/xTmzB2ht3J3Sm3/2A08kmG9pth9h9CyjBSmqkP6+SxVnbAUbkIZz14M5dvJCBf8bTF1MdhIoLS8Io+P6ygMATxOsdwsigX+hKUoL+IiZYXHTnSP0tvesWrLmsE6H7Hp0zVV1ryMo32ljWw5654kTCrKjGYXEFWNStiol9Lrt4DOqizjm1GM5/72nRICUhHGsnWrFzUMdry0vsWv7MYs7fa9wxXAtLfFQR1TOIks2SK3MJ8FSd9YPjVWcWBuMROuv2I2XbWnS6m99NW1IjglE57wnh6fozYeZDjDWAS6Z1dNxIFOHWSHjYNgHz7x7uXk2UkZmJ4bwPtBBm17YAsg1KrpVI+v8HmEqI6+G05p3l7gsG3jZoFKkBU2sHK5lKwx3blexG87qLK0ZMqvhnjLWXhyc0W29V8cAyBq2ERGAHuSfGS4smQlMRUn/AxhI1YpW/LqXi67bMtRjutosaoiEqKkFERMt4IE8/u13Wy2kNtgZZLZGi464YFZSOO/uNe8bpeUJ2qj309HRSJyf6P+7eDQGmEqZI7UoKXvCVxIi1WOqucVNIY/ZmeF1p44Rp62QeyQXC0wurEOzJUfgozi2Wn2lZ1soxXFunvX4j6HUMhA23Cl0V8uiFGf5cqUVdnr1PI90kudXPsgN/baW/AbxQuHNdKVLwsn2JoabO94MtR7PlHRVRrOLA75vdUhb8CaVS7GOyp+1Q2U/bt9I0vZoTrRbJV5MNXWXlPi8V3p3ek100rku2FWW2LP8B3YghonRgazKQ6CVGNIpgtk1qVHEvYenDpa8TGI9GVq4p4H5X1w5fgBcdReyB7uhCQogw7ipCWXtl1ZknaO3UlS/eP+uqjRxaSUE2WqB8ktoxJz95BjaHsqJwHixGqAxn2OusaFC7N0o29+R+fDRSSD5WoJux4kw5RMb5fx7BYzKDXjHa5V02hSsN79TkL+H50zHxzJPQlMz2FOOc2nOZFuX4VWnbKQi5N0g6ILi1GI7frawgAjKwIXsP/lBdp2HtZdXwfEVc0HryPwt7EYWXmkjbL7CaZXZpot9JU4x8mIEwf/ru57I9DXvglBOf2ejySg06PKLJrj/ILrWQ2Qs/23ORxxuSarOuVdWfe0JTuij9kpLdDoE6oEYkodBkTpXx9ZL4Bd7R0pvS4NvZSN0P20uijKENJiUMtV79BRXJt0wsHTOxWJzoboDourxyxJ7JAs8MgjcpFNjE3a9igW5869rZCL5N/OVL550oKp1fAdSFMR12n5HwH4qa9Y3p1+2MxK1UcoWe9rUHXU/GT8u3zyZ9aQJlV/Ln6UtpNOdhUJMRHCFVh7oXAggA52eA75czWEWwuBQAHNtvjWg/4O/tbkLi5B/LgMxHaSYOLSTWyTppbmJ5ITAyG3gE1+IBFgYV/nnlsOWTBH1MQvB4q+5DsNMYmrr27/ScAo+tLv2QlXiKD4UqcYQ8L+F4kOAqWa+8rl0z6rNtj+vrXoo4GnC6I3ogWsb6ClLg5Up8+Ne+t5SBmpY6G8Ix3DGZAInofYqvn4pBxKScjRejM3Q8JthxsdM980b4TpdaTt/8cqAZZ51xJD6LWC67VwzB/jxQT8btEXeg9W6y/hbunkBNcu6Cudl8hnMCSR4jWCa8Zhp9XcZdi4GE9KcvpFdwKK3sqYpD6ijJ4StzO6b6W+A3jc15df/uCPKezOnUbp9MfYo836soBS5L7Y2eWEWBrjcw19A6nTaDxn7hjQTbYw2n/xDmq/942wGybzxIcllFud7Adt8L27/j6+o2saP0fcL1kc03NtgZ+x/P+3UKLpTWOk127/+aGIBxByYnghQbk1QEAoSkgmiv3d0LGoFdnY6+Hj/jbH3Hg8rWERBS5J6dkDJFRU1uf+abL9gk3JfqJJEAdsj/R0POlXZ4jS+ODAeUOv+uKw5x5E2YEj6s6np2TafoM5C+pyDdaSJw+MCU/9byMZ/lIDqByYXVE3GLpclMCBsjf/OUGF6xGthWeMD3JpiK/K/kVSCZyV3wvTaXDcQAqsvoPK0P2stXHdksPuPgxJ8RiTR5TKEB9exxbCV5vzH0+44SGeDb12SPF/EcfcWbqk5bGLK6u28hEgKYphzr9rP0trGIfVoSGg2hdIGiauupPKFoYIYFACD5bLaRqMLwd8x33R6ee5TIFTeocE2WBxzYit6mJX2ifnWemz+HyxXgvYRDlMHI7xs2jpXzBTECGN/lqh463+o0+zpy5q0+ug1m1gyDAIPXWJZ78tyP6o1WDFBeyeVRO02tjwebpKlUNdWZX4MPgSL1gX/W9a99V55clqnGLeiui7SrCJNe743ZtnTn605L+SUnsG5jaH7r5e0IEITZEoNZo9ubXO8Phf1QXqpUho5kADKq44tmP30qEdsS0jgPmFEA7hWkpQ7VwVbmmfdKVZSB6kQ1a141xSNnkReXN41bB7kHvrBe9LUvh0b4UO3i7mP0iEzwFfGyZ5gjw+eNiHO87VX9hgT+L9KtlSQJ3mrlcV0C539Ej2tzI9bBtTJO+HQJs2kGM4JXIwzAauSwCpRhYkoTLLd7PkHcjR8AAAAA='; // app icon (assets/icons), embedded by tools/panel_icons.py
    const VERSION = (typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version) || '1.2.0';
    const HOST = location.hostname;

    /* ───────────────────────── storage ───────────────────────── */

    const clone = o => JSON.parse(JSON.stringify(o));
    const get = (k, d) => { try { const v = GM_getValue(k); return v === undefined ? clone(d) : v; } catch { return clone(d); } };
    const set = (k, v) => { try { GM_setValue(k, v); } catch {} };

    const ROWS = APP.sections.flatMap(s => s.rows);
    // skip: scripts left as they are; offSites: sites where Aero Bubble is off (both set on the Scripts tab)
    const DEFAULTS = Object.assign({ enabled: true, log: false, appearance: 'auto', skip: [], offSites: [] }, Object.fromEntries(ROWS.map(r => [r.key, r.default])));

    // Every saved value is checked against its control, so old or broken data never breaks the panel.
    function loadSettings() {
        const saved = get('settings', {}), s = clone(DEFAULTS);
        for (const k of Object.keys(s)) if (saved && k in saved) s[k] = saved[k];
        for (const k of ['enabled', 'log']) s[k] = s[k] !== false && s[k] !== true ? DEFAULTS[k] : s[k];
        if (!['auto', 'light', 'dark'].includes(s.appearance)) s.appearance = 'auto';
        // the two lists keep only short, plain names (a script's folder name, a site's host), at most 64 of each
        const names = (v, re) => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && x.length <= 80 && re.test(x)))].slice(0, 64) : [];
        s.skip = names(s.skip, /^[a-z0-9-]+$/); s.offSites = names(s.offSites, /^[a-z0-9.-]+$/);
        for (const r of ROWS) {
            const v = s[r.key];
            if (r.type === 'toggle' && typeof v !== 'boolean') s[r.key] = r.default;
            if (r.type === 'choice' && !r.options.some(o => o[0] === v)) s[r.key] = r.default;
            if (r.type === 'slider') s[r.key] = typeof v === 'number' && isFinite(v) ? Math.min(r.max, Math.max(r.min, v)) : r.default;
        }
        return s;
    }
    const S = { settings: loadSettings() };
    function save(patch) { S.settings = Object.assign(loadSettings(), patch); set('settings', S.settings); FEATURES.apply(S.settings); ui.render(); }

    const log = (...a) => { if (S.settings.log) console.log('%c[' + APP.slug + ']', 'color:' + APP.accent + ';font-weight:600', ...a); };

    // Counters for things the script does on its own, per device since install (CLAUDE.md: Counters).
    const COUNTS = {
        all() { const c = get('counts', {}); return c && typeof c === 'object' ? c : {}; },
        bump(key, n = 1) { const c = this.all(); c[key] = (+c[key] || 0) + n; set('counts', c); },
        line(row, key) {
            const def = APP.counters.find(c => c.key === key), n = +this.all()[key] || 0;
            if (!def || !n) return;
            row.querySelector('.tx')?.append(h('div', { class: 'cnt', text: `${def.did} ${n.toLocaleString()} ${n === 1 ? def.one : def.many} so far` }));
        },
    };

    /* ───────────────────────── features ───────────────────────── */

    // What Aero Bubble does (CLAUDE.md: Add-ons). It never touches another script's code: it writes one sheet into the
    // page and sets <html data-gw-addon>, and every Glassware script copies the sheet into its own panel and tags its
    // parts. On the five sites it restyles, a pre-rendered scene sits behind the page, recoloured from the art the Molten
    // scripts pick, with sprites drifting over it; splashes and sounds answer the controls. Off, all of it goes.

    // <html>, once there is one (set in the start section below, before anything else runs)
    let de = document.documentElement;
    // the sites whose own pages get the scene; anywhere else only the script panels change
    const SITES = { 'youtube.com': 'youtube', 'm.youtube.com': 'youtube', 'music.youtube.com': 'ytm', 'reddit.com': 'reddit',
        'old.reddit.com': 'reddit', 'sh.reddit.com': 'reddit', 'discord.com': 'discord', 'anilist.co': 'anilist' };
    const SITE = SITES[HOST.replace(/^www\./, '')] || null;
    const NAMES = { 'molten-tools': 'Molten Tools', 'molten-for-reddit': 'Molten for Reddit', 'molten-for-reddit-mobile': 'Molten for Reddit Mobile',
        'molten-for-discord': 'Molten for Discord', 'kaleidoscope': 'Kaleidoscope', 'kaleidoscope-mobile': 'Kaleidoscope Mobile', 'prism': 'Prism',
        'hourglass': 'Hourglass', 'looking-glass': 'Looking-Glass', 'etch': 'Etch', 'aero-bubble': 'Aero Bubble' };
    const nameOf = slug => NAMES[slug] || slug.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
    // each style's wax colour when the page has no art of its own
    const GEL = { lava: [255, 140, 60], aqua: [255, 96, 176] };
    const TINT = { lava: '140,200,255', aqua: '80,210,255' };
    const FONT = '"Frutiger","Frutiger Next Pro","Segoe UI","Myriad Pro",Selawik,"Helvetica Neue",Arial,sans-serif';

    // aero:scenes start
    const SCENES = {"aqua-day-desk":{"e":2.17827,"d":0.99882,"w":1440,"h":810},"aqua-day-phone":{"e":3.63404,"d":0.98309,"w":810,"h":1440},"aqua-night-desk":{"e":15.40383,"d":2.33551,"w":1440,"h":810},"aqua-night-phone":{"e":16.42818,"d":2.27555,"w":810,"h":1440},"lava-day-desk":{"e":2.09001,"d":1.6061,"w":1440,"h":810},"lava-day-phone":{"e":2.05748,"d":1.41573,"w":810,"h":1440},"lava-night-desk":{"e":16.24136,"d":3.82934,"w":1440,"h":810},"lava-night-phone":{"e":15.26464,"d":3.63126,"w":810,"h":1440}};
    // aero:scenes end

    // aero:compose start
    // Recolours a pre-rendered scene from the page's art (tools/aero/build.py explains the two pictures):
    // scene = E + W * D in linear light, then the same curve build.py previews with (a little extra saturation,
    // ACES at 0.72 exposure, gamma, a soft vignette). e and d are the two pictures' RGBA bytes, se and sd their
    // scales from scenes.json, rgb the art colour in sRGB bytes; out receives the finished RGBA bytes. y0 and H let it
    // work in slices (rows y0 to y0 + h of a picture H rows tall), so the script never holds the page up for long.
    // Lookup tables keep it to a few multiplies a pixel: a full HD scene takes a few tens of milliseconds, and it
    // runs only when the art colour changes.
    function aeroCompose(e, d, se, sd, rgb, w, h, out, y0 = 0, H = h) {
      const dec = (s) => { const t = new Float32Array(256); for (let i = 0; i < 256; i++) t[i] = Math.pow(i / 255, 2.2) * s; return t; };
      const E = dec(se), D = dec(sd);
      const W = rgb.map(v => Math.pow(Math.max(0, Math.min(255, v)) / 255, 2.2));
      // the curve on 0..MAX, indexed by the square root of the value so the darks, where it's steepest, get fine steps
      // (past MAX it's flat white anyway)
      const MAX = 16, N = 4096, curve = new Uint8ClampedArray(N + 1);
      for (let i = 0; i <= N; i++) {
        const x = (i / N) * (i / N) * MAX * 0.72;
        const a = Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));
        curve[i] = Math.pow(a, 1 / 2.2) * 255 + 0.5;
      }
      const K = N / Math.sqrt(MAX), SAT = 1.18;
      for (let y = 0, i = 0; y < h; y++) {
        const dy = (y0 + y) / H - 0.5;
        for (let x = 0; x < w; x++, i += 4) {
          let r = E[e[i]] + W[0] * D[d[i]], g = E[e[i + 1]] + W[1] * D[d[i + 1]], b = E[e[i + 2]] + W[2] * D[d[i + 2]];
          const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          r = l + (r - l) * SAT; g = l + (g - l) * SAT; b = l + (b - l) * SAT;
          const dx = x / w - 0.5, v = 0.92 + 0.08 * Math.min(1, Math.max(0, (1.2 - Math.sqrt(dx * dx + dy * dy)) / 0.9));
          out[i] = curve[Math.min(N, Math.sqrt(Math.max(0, r)) * K + 0.5 | 0)] * v;
          out[i + 1] = curve[Math.min(N, Math.sqrt(Math.max(0, g)) * K + 0.5 | 0)] * v;
          out[i + 2] = curve[Math.min(N, Math.sqrt(Math.max(0, b)) * K + 0.5 | 0)] * v;
          out[i + 3] = 255;
        }
      }
      return out;
    }
    // aero:compose end

    // The sheet every script copies into its panel. It never changes while Aero Bubble runs: colours come from
    // variables on <html>, which reach into every shadow root. It adds to each panel rather than replacing it: the
    // panel keeps its own glass colour, which its text was made to stand out against, and gains a gloss band, a glow of
    // the art and the water, a deeper blur, a white rim and the Frutiger font. Only on-states (a picked segment or tab,
    // a switch that's on, an "on" chip) turn to gel, with text chosen to stand out on it. Sizes and corners are left
    // alone (the frame's rules still hold).
    const GLOSS = 'linear-gradient(180deg,rgba(255,255,255,.78) 0,rgba(255,255,255,.26) 46%,rgba(255,255,255,0) 52%,rgba(255,255,255,.14) 100%)';
    const SOFTGLOSS = 'linear-gradient(180deg,rgba(255,255,255,.42) 0,rgba(255,255,255,.1) 48%,rgba(255,255,255,0) 52%)';
    const GELFILL = 'linear-gradient(180deg,color-mix(in srgb,var(--aero-gel) 62%,#fff),var(--aero-gel) 56%,color-mix(in srgb,var(--aero-gel) 76%,#000))';
    // the picked tab is Aqua blue whatever the art, dark enough under white text
    const AQUAFILL = 'linear-gradient(180deg,#5fb6f2,#1f7fd0 56%,#125ea6)';
    const X3 = p => `[data-gw~=${p}][data-gw~=${p}][data-gw~=${p}]`;
    const GEL_ON = `background:${GLOSS},${GELFILL},var(--aero-gel)!important;color:var(--aero-ink)!important;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.45),0 1px 3px rgba(0,30,70,.3),0 0 14px -4px var(--aero-gel)!important`;
    const SHEET = `
[data-gw~=panel],[data-gw~=toast],[data-gw~=menu],[data-gw~=block-card]{
  font-family:var(--aero-font)!important;
  background-image:linear-gradient(180deg,rgba(255,255,255,.22) 0,rgba(255,255,255,.05) 52px,rgba(255,255,255,0) 53px),
    radial-gradient(120% 40% at 0% 0%,color-mix(in srgb,var(--aero-gel) 14%,transparent),transparent 70%),
    radial-gradient(90% 36% at 100% 100%,color-mix(in srgb,var(--aero-tint) 16%,transparent),transparent 70%)!important;
  backdrop-filter:blur(26px) saturate(200%) brightness(1.05)!important;-webkit-backdrop-filter:blur(26px) saturate(200%) brightness(1.05)!important;
  border-color:rgba(255,255,255,.85)!important;
  box-shadow:0 0 0 1px color-mix(in srgb,var(--aero-tint) 50%,transparent),0 0 26px -4px var(--aero-glow,transparent),
    0 0 calc(30px * var(--aero-pulse,0)) calc(-6px + 4px * var(--aero-pulse,0)) color-mix(in srgb,var(--aero-gel) calc(85% * var(--aero-pulse,0)),transparent),
    0 24px 60px -18px rgba(0,40,90,.55),inset 0 1px 0 #fff,inset 0 -1px 0 rgba(255,255,255,.3)!important}
[data-gw~=panel] ::-webkit-scrollbar,[data-gw~=panel]::-webkit-scrollbar{width:10px;height:10px}
[data-gw~=panel] ::-webkit-scrollbar-track,[data-gw~=panel]::-webkit-scrollbar-track{background:transparent}
[data-gw~=panel] ::-webkit-scrollbar-thumb,[data-gw~=panel]::-webkit-scrollbar-thumb{border-radius:99px;border:2px solid transparent;
  background:linear-gradient(90deg,#d8f2ff,#6cc0f5 48%,#2a86d4) padding-box;box-shadow:inset 0 1px 0 rgba(255,255,255,.8)}
/* caustic light: two copies of a faint tile drifting across each other, on a layer over the panel that lets clicks
   through. Fixed inside the panel (its backdrop-filter holds it there), so it doesn't scroll away; a layer of its own
   that steps 8 times a second, so the panel's text and frost aren't repainted. Paused while Caustic light is off */
[data-gw~=panel]::after{content:''!important;position:fixed!important;inset:0!important;border-radius:inherit!important;pointer-events:none!important;
  background:var(--aero-caustic,none) 0 0/256px 256px repeat,var(--aero-caustic,none) 0 0/352px 352px repeat!important;will-change:transform;
  animation:aero-caustic 64s steps(512) infinite!important;animation-play-state:var(--aero-caustic-play,paused)!important}
@keyframes aero-caustic{from{background-position:0 0,0 0}to{background-position:256px 512px,-704px 352px}}
${X3('icon')}{box-shadow:inset 0 11px 10px -7px rgba(255,255,255,.85),inset 0 -3px 6px rgba(0,30,80,.25),0 4px 14px -4px color-mix(in srgb,var(--aero-gel) 80%,transparent)!important}
${X3('segments')}{box-shadow:inset 0 1px 3px rgba(0,20,60,.22),0 1px 0 rgba(255,255,255,.55)!important}
${X3('tabs')}{background:none!important;box-shadow:none!important;gap:6px!important}
${X3('tab')}{background:${SOFTGLOSS},color-mix(in srgb,currentColor 7%,transparent)!important;border:1px solid rgba(255,255,255,.7)!important;border-radius:999px!important;
  box-shadow:0 1px 2px rgba(0,30,70,.16)!important}
${X3('tab')}:is([data-gw~=selected],.on,[aria-selected=true],[aria-pressed=true]){background:${GLOSS},${AQUAFILL},#1f7fd0!important;color:#fff!important;border-color:rgba(255,255,255,.8)!important;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),0 1px 4px rgba(0,40,100,.35),0 0 12px -4px #2f9be8!important}
${X3('segment')}:is([data-gw~=selected],.on,[aria-checked=true],[aria-pressed=true]),${X3('chip')}.on{${GEL_ON}}
${X3('close')}{background:${GLOSS},radial-gradient(120% 100% at 50% 110%,#ff8a7a,transparent 60%),linear-gradient(180deg,#f26b5b,#d62d20 60%,#a81b12),#d62d20!important;color:#fff!important;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.45),0 1px 3px rgba(120,10,0,.4)!important}
${X3('mode')}{background:${GLOSS},color-mix(in srgb,currentColor 14%,transparent)!important;box-shadow:inset 0 1px 2px rgba(0,20,60,.25),0 1px 0 rgba(255,255,255,.6)!important}
${X3('segment')}:is([data-gw~=selected],.on,[aria-checked=true],[aria-pressed=true]) *,${X3('tab')}:is([data-gw~=selected],.on,[aria-selected=true],[aria-pressed=true]) *,${X3('close')} *{color:inherit!important}
${X3('switch')}{background:${GLOSS},color-mix(in srgb,currentColor 18%,transparent)!important;
  box-shadow:inset 0 1px 3px rgba(0,20,60,.32),0 1px 0 rgba(255,255,255,.6)!important}
${X3('switch')}[aria-checked=true],${X3('switch')}:checked{background:${GLOSS},radial-gradient(120% 90% at 50% 115%,color-mix(in srgb,var(--aero-gel) 55%,#fff),transparent 62%),${GELFILL},var(--aero-gel)!important;
  box-shadow:inset 0 1px 3px rgba(0,20,60,.3),0 0 12px -2px var(--aero-gel),0 1px 0 rgba(255,255,255,.6)!important}
${X3('switch')}::after,${X3('switch')}::before{background:radial-gradient(circle at 36% 30%,#fff 0 20%,#f0f9ff 42%,#bcdff4 100%)!important;
  box-shadow:0 1px 3px rgba(0,30,70,.45),inset 0 -2px 3px rgba(0,60,120,.22)!important}
${X3('button')}{background-image:${SOFTGLOSS}!important;box-shadow:0 1px 3px rgba(0,30,70,.22),inset 0 0 0 1px rgba(255,255,255,.35)!important}
${X3('card')}{background-image:${SOFTGLOSS.replace('.42', '.2').replace('.1)', '.04)')}!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.5)!important}
${X3('field')}{box-shadow:inset 0 1px 3px rgba(0,20,60,.22)!important}
${X3('slider')}{accent-color:var(--aero-gel)!important}
${X3('grip')}{background:linear-gradient(180deg,#fff,color-mix(in srgb,var(--aero-tint) 60%,#fff))!important}
${X3('lava-button')}{background:${GLOSS},${GELFILL},var(--aero-gel)!important;box-shadow:0 4px 18px -4px var(--aero-gel),inset 0 0 0 1px rgba(255,255,255,.5)!important}
`;

    // The five sites, restyled so the scene shows through: their own backgrounds go, a veil in the page's own light or
    // dark keeps text readable, and the bars that stay on screen become glass.
    // the site's bars: liquid glass (--aero-liquid bends what's behind at the rim) over a blur
    const GLASSBAR = 'background:linear-gradient(180deg,color-mix(in srgb,var(--aero-veil) 86%,transparent),color-mix(in srgb,var(--aero-veil) 62%,transparent))!important;'
        + 'backdrop-filter:var(--aero-liquid,) blur(20px) saturate(180%)!important;-webkit-backdrop-filter:var(--aero-liquid,) blur(20px) saturate(180%)!important;'
        + 'box-shadow:inset 0 1px 0 rgba(255,255,255,.75),0 8px 24px -14px rgba(0,50,100,.35)!important';
    // YouTube Music by day: it only comes dark, so its text, icons and menus turn light here (tried on the real site).
    // Its logo is a picture with white lettering, so it gets a thin navy edge instead of a swap.
    const INK = '#0b2239', INK2 = 'rgba(11,34,57,.68)';
    const YTM_LIGHT = `html[data-aero-light] ytmusic-app,html[data-aero-light] ytmusic-app-layout,html[data-aero-light] ytmusic-popup-container,html[data-aero-light] tp-yt-iron-dropdown{
  --ytmusic-text-primary:${INK}!important;--ytmusic-text-secondary:${INK2}!important;--yt-spec-text-primary:${INK}!important;--yt-spec-text-secondary:${INK2}!important;
  --yt-spec-icon-active-other:${INK}!important;--yt-spec-icon-inactive:${INK2}!important;--iron-icon-fill-color:${INK}!important;--ytmusic-color-white1:${INK}!important;
  --ytmusic-color-white1-alpha70:${INK2}!important;--ytmusic-color-white1-alpha50:rgba(11,34,57,.55)!important;--ytmusic-color-white1-alpha10:rgba(255,255,255,.55)!important;
  --ytmusic-color-white1-alpha15:rgba(255,255,255,.6)!important;--ytmusic-color-white1-alpha20:rgba(255,255,255,.65)!important;--yt-spec-10-percent-layer:rgba(11,34,57,.12)!important;
  --yt-spec-badge-chip-background:rgba(255,255,255,.6)!important;--ytmusic-general-background-a:rgba(255,255,255,.88)!important;--ytmusic-brand-background-solid:rgba(255,255,255,.92)!important;color:${INK}!important}
html[data-aero-light] ytmusic-app :is(yt-formatted-string,a,span,h1,h2,h3,.title,.text,input,button,yt-icon,tp-yt-paper-icon-button,[class*=ytSpecButton]){color:${INK}!important;text-shadow:0 1px 0 rgba(255,255,255,.55)!important}
html[data-aero-light] ytmusic-app :is(.subtitle,.subtitle *,.byline,.secondary-flex-columns *,.strapline *){color:${INK2}!important}
html[data-aero-light] ytmusic-app input::placeholder{color:rgba(11,34,57,.55)!important}
html[data-aero-light] ytmusic-search-box :is(#input-box,.search-container,tp-yt-paper-input){background:rgba(255,255,255,.92)!important;border-radius:999px!important}
html[data-aero-light] ytmusic-chip-cloud-chip-renderer :is(a,.gradient-box){background:linear-gradient(180deg,rgba(255,255,255,.95),rgba(220,240,255,.75))!important;border:1px solid rgba(255,255,255,.9)!important;box-shadow:0 1px 3px rgba(0,40,90,.2)!important}
html[data-aero-light] ytmusic-guide-entry-renderer:is([active],:hover) tp-yt-paper-item{background:linear-gradient(180deg,rgba(255,255,255,.95),rgba(210,235,255,.75))!important;box-shadow:inset 0 0 0 1px #fff,0 1px 3px rgba(0,40,90,.2)!important;border-radius:10px!important}
html[data-aero-light] ytmusic-nav-bar ytmusic-logo img.logo{filter:drop-shadow(0 0 .6px rgba(0,30,60,.95)) drop-shadow(0 1px 1.5px rgba(0,30,60,.55))!important}`;
    const SITE_CSS = {
        // only the page's own background goes: menus, pop-ups and the Premium bar draw theirs from the other variables
        ytm: `ytmusic-app,ytmusic-app-layout{--ytmusic-background:transparent!important;--ytmusic-general-background-c:transparent!important}
ytmusic-app,ytmusic-app-layout,#layout.ytmusic-app,ytmusic-browse-response,ytmusic-search-page,#content.ytmusic-app{background:transparent!important}
ytmusic-nav-bar,ytmusic-player-bar,tp-yt-app-drawer #contentContainer,#guide-wrapper.ytmusic-app{${GLASSBAR}}
${YTM_LIGHT}`,
        youtube: `html{--yt-spec-base-background:transparent!important;--yt-spec-general-background-a:transparent!important}
ytd-app,#content.ytd-app,ytd-page-manager,ytd-browse,ytd-watch-flexy,ytd-two-column-browse-results-renderer{background:transparent!important}
#background.ytd-masthead,#masthead-container,tp-yt-app-drawer #contentContainer,ytd-mini-guide-renderer{${GLASSBAR}}`,
        reddit: `html,body,shreddit-app,.grid-container,#main-content{background:transparent!important}
reddit-header-large,header,reddit-sidebar-nav,#left-sidebar-container{${GLASSBAR}}`,
        discord: `html .theme-dark,html .theme-light,html .theme-midnight,html .theme-darker{--background-primary:transparent;--background-secondary:color-mix(in srgb,var(--aero-veil) 45%,transparent);
  --background-secondary-alt:color-mix(in srgb,var(--aero-veil) 45%,transparent);--background-tertiary:color-mix(in srgb,var(--aero-veil) 55%,transparent);
  --bg-base-primary:transparent;--bg-base-secondary:color-mix(in srgb,var(--aero-veil) 45%,transparent);--bg-base-tertiary:color-mix(in srgb,var(--aero-veil) 55%,transparent);
  --background-base-lowest:transparent;--background-base-lower:transparent;--background-base-low:color-mix(in srgb,var(--aero-veil) 45%,transparent);
  --chat-background-default:transparent;--app-frame-background:transparent}
html,body,#app-mount,[class*=appMount],[class*=bg_]{background:transparent!important}`,
        anilist: `html,body,#app,.page-content{background:transparent!important}
.nav,#nav,.header .nav{${GLASSBAR}}`,
    };

    const A = { on: false, sheet: null, siteStyle: null, gen: 0, art: null, rgb: null, style: null, night: null, skipSet: false,
        scene: null, live: null, veil: null, mo: null, tick: 0, listening: false, audio: null, s: null };

    const lum = c => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
    // the art colour a Molten script reported (the first one found), or the style's own
    function artColour() {
        for (const a of de.attributes) if (a.name.startsWith('data-gw-art-')) {
            const c = (a.value.split(' ')[0] || '').split(',').map(Number);
            if (c.length === 3 && c.every(v => isFinite(v) && v >= 0 && v <= 255)) return c;
        }
        return null;
    }
    // the page's own light or dark, read from its text: light text means a dark page
    const pageDark = () => { try { const c = getComputedStyle(document.body || de).color.match(/\d+(\.\d+)?/g).map(Number); return lum(c) > .4; } catch { return false; } };
    const portrait = () => innerHeight > innerWidth;
    // Day or night: the Time of day setting, or the device's light or dark when it's set to Device
    // Sun: sunrise and sunset worked out on the device, nothing asked and nothing online. The longitude comes from the
    // time zone's standard offset (15 degrees an hour), the latitude is a mid-northern 40 degrees: close enough to
    // switch within about half an hour of the real sunrise and sunset in most places.
    function sunUp(now = new Date()) {
        const y = now.getFullYear(), std = Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset());
        const lon = -std / 4, lat = 40 * Math.PI / 180;
        const day = Math.floor((Date.UTC(y, now.getMonth(), now.getDate()) - Date.UTC(y, 0, 0)) / 864e5);
        const g = 2 * Math.PI / 365 * (day - 1 + (now.getUTCHours() - 12) / 24);
        const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
        const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
        const cosH = (Math.cos(90.833 * Math.PI / 180) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl));
        if (cosH <= -1) return true; if (cosH >= 1) return false;
        const H = Math.acos(cosH) * 180 / Math.PI;
        const noon = 720 - 4 * lon - eqt;                                 // minutes after midnight, UTC
        const t = now.getUTCHours() * 60 + now.getUTCMinutes();
        const d = ((t - noon) % 1440 + 2160) % 1440 - 720;                // minutes from solar noon
        return Math.abs(d) < 4 * H;
    }
    const night = () => A.s.time === 'night' || (A.s.time === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches) || (A.s.time === 'sun' && !sunUp());
    // Light glass on the site: by day, on YouTube Music (which has no light theme, so Aero Bubble makes one) and on any
    // of the other sites that's in its own light theme. A site in its dark theme keeps dark glass, so its light text
    // stays readable.
    const lightUI = () => !!SITE && !night() && (SITE === 'ytm' || !pageDark());
    const veil = () => lightUI() ? 'rgb(236,247,255)' : 'rgb(6,18,40)';

    function setVars() {
        A.night = night();
        const s = A.s, rgb = A.art || GEL[s.style];
        A.rgb = rgb;
        de.style.setProperty('--aero-gel', `rgb(${rgb.join(',')})`);
        // text on the gel: whichever of deep navy and white stands out more against it
        const L = lum(rgb), dark = (L + .05) / (lum([11, 30, 51]) + .05), light = 1.05 / (L + .05);
        de.style.setProperty('--aero-ink', dark >= light ? '#0b1e33' : '#ffffff');
        de.style.setProperty('--aero-tint', `rgb(${TINT[s.style]})`);
        de.style.setProperty('--aero-font', FONT);
        de.style.setProperty('--aero-veil', veil());
        // by night every panel glows green at its edge, like the jellyfish lamps
        de.style.setProperty('--aero-glow', night() ? 'rgba(140,255,110,.55)' : 'transparent');
        Caustic.vars(); Look.vars();
    }
    const VARS = ['--aero-gel', '--aero-ink', '--aero-tint', '--aero-font', '--aero-veil', '--aero-glow', '--aero-caustic', '--aero-caustic-play', '--aero-pulse', '--aero-cursor', '--aero-liquid'];

    /* ── the scene: a pre-rendered picture behind the page, recoloured from the art ── */

    // A picture Tampermonkey downloaded (@resource), as raw bytes: a data: address is decoded here, anything else
    // fetched (the page's own address rules don't apply to either).
    async function resourceBytes(name) {
        let url;
        try { url = GM_getResourceURL(name, false); } catch { url = GM_getResourceURL(name); }
        if (!url) throw new Error('missing picture ' + name);
        if (url.startsWith('data:')) {
            const b64 = url.slice(url.indexOf(',') + 1), bin = atob(b64), out = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
            return out;
        }
        return new Uint8Array(await (await fetch(url)).arrayBuffer());
    }
    async function resourcePixels(name) {
        const bmp = await createImageBitmap(new Blob([await resourceBytes(name)], { type: 'image/webp' }));
        const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0); bmp.close?.();
        return x.getImageData(0, 0, c.width, c.height).data;
    }
    // sprites load once, on first use; sprites[name] is the picture once it has arrived
    const sprites = {}, loading = {};
    const sprite = name => { if (!loading[name]) loading[name] = resourceBytes(name).then(b => createImageBitmap(new Blob([b], { type: 'image/webp' }))).then(b => { sprites[name] = b; }, () => {}); };

    // On all five sites: glossy Aero scrollbars, the pale blue gloss of a hovered menu item, the glossy pointer
    const SITE_COMMON = `html[data-aero-site] *{scrollbar-color:auto!important}
html[data-aero-site] ::-webkit-scrollbar{width:13px;height:13px}
html[data-aero-site] ::-webkit-scrollbar-track{background:linear-gradient(90deg,rgba(255,255,255,.22),rgba(255,255,255,.06));border-radius:99px}
html[data-aero-site] ::-webkit-scrollbar-thumb{border-radius:99px;border:3px solid transparent;background:linear-gradient(90deg,#d8f2ff,#6cc0f5 48%,#2a86d4) padding-box;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.85)}
html[data-aero-site] ::-webkit-scrollbar-thumb:hover{background:linear-gradient(90deg,#e8f8ff,#86cdf8 48%,#3a94e0) padding-box}
html[data-aero-site] :is([role=menuitem],[role=option],tp-yt-paper-item,ytd-menu-service-item-renderer,ytmusic-menu-navigation-item-renderer,ytmusic-menu-service-item-renderer):hover{
  background:linear-gradient(180deg,rgba(225,244,255,.5),rgba(140,205,250,.32))!important;box-shadow:inset 0 0 0 1px rgba(120,195,245,.75),inset 0 1px 0 rgba(255,255,255,.7)!important;border-radius:4px!important}
html[data-aero-site],html[data-aero-site] body{cursor:var(--aero-cursor,auto),auto}
`;
    // YouTube Music and YouTube: the seek bar as a glass tube with water flowing in it, the play button a glossy orb
    // that sends out ripples while a song plays, and a lens flare that sweeps across art and thumbnails you point at.
    // The bar keeps its own colour (or Molten's); only the glass and the flow are added on top.
    const TUBE = `border-radius:99px!important;background-image:linear-gradient(180deg,rgba(255,255,255,.75),rgba(255,255,255,.18) 45%,rgba(255,255,255,0) 55%,rgba(255,255,255,.2)),
    repeating-linear-gradient(110deg,rgba(255,255,255,0) 0 12px,rgba(255,255,255,.32) 12px 17px,rgba(255,255,255,0) 17px 30px)!important;
  background-size:auto,60px 100%!important;animation:aero-flow 1.8s linear infinite!important`;
    const TRACK = `border-radius:99px!important;background-image:linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,.1) 50%,rgba(0,40,80,.16))!important;
  box-shadow:inset 0 1px 2px rgba(0,30,70,.35),0 1px 0 rgba(255,255,255,.45)!important`;
    const FLARE = `content:'';position:absolute;inset:0;pointer-events:none;border-radius:inherit;z-index:3;mix-blend-mode:screen;
  background:radial-gradient(circle at 26% 24%,rgba(255,255,255,.95) 0 1.5%,rgba(255,255,255,.4) 3.5%,transparent 12%),
    radial-gradient(circle at 26% 24%,transparent 17%,rgba(255,120,200,.22) 19%,rgba(120,230,255,.22) 22%,transparent 25%),
    radial-gradient(circle at 62% 60%,rgba(180,230,255,.28) 0 2%,transparent 5%),radial-gradient(circle at 80% 78%,rgba(255,200,140,.22) 0 3%,transparent 7%),
    linear-gradient(115deg,transparent 38%,rgba(255,255,255,.5) 50%,transparent 62%);
  background-size:100% 100%,100% 100%,100% 100%,100% 100%,260% 100%;background-repeat:no-repeat;animation:aero-sweep .9s ease-out forwards`;
    const MEDIA_CSS = `@keyframes aero-flow{to{background-position:0 0,60px 0}}
@keyframes aero-sweep{from{background-position:0 0,0 0,0 0,0 0,140% 0}to{background-position:0 0,0 0,0 0,0 0,-40% 0}}
@keyframes aero-ring{from{box-shadow:0 0 0 0 color-mix(in srgb,var(--aero-gel) 70%,transparent)}to{box-shadow:0 0 0 14px transparent}}
html[data-aero-site] ytmusic-player-bar #primaryProgress.tp-yt-paper-progress,html[data-aero-site] .ytp-play-progress{${TUBE}}
html[data-aero-site] ytmusic-player-bar #progressContainer.tp-yt-paper-progress,html[data-aero-site] .ytp-progress-list{${TRACK}}
html[data-aero-site] ytmusic-player-bar #play-pause-button{border-radius:50%!important;
  background:linear-gradient(180deg,rgba(255,255,255,.85) 0,rgba(255,255,255,.25) 46%,rgba(255,255,255,0) 52%),radial-gradient(120% 90% at 50% 115%,color-mix(in srgb,var(--aero-gel) 55%,#fff),transparent 62%),var(--aero-gel)!important;
  color:var(--aero-ink)!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.5),0 2px 8px -2px color-mix(in srgb,var(--aero-gel) 80%,transparent)!important}
html[data-aero-site] ytmusic-player-bar #play-pause-button[aria-label=Pause],html[data-aero-site] ytmusic-player-bar #play-pause-button[title=Pause]{animation:aero-ring 1.6s ease-out infinite!important}
html[data-aero-site] :is(ytd-thumbnail a#thumbnail,yt-thumbnail-view-model,ytmusic-two-row-item-renderer .image-wrapper,ytmusic-player #song-image){position:relative}
html[data-aero-site] :is(ytd-thumbnail a#thumbnail,yt-thumbnail-view-model,ytmusic-two-row-item-renderer .image-wrapper,ytmusic-player #song-image):hover::after{${FLARE}}
`;

    const SCENE_CSS = `#aero-scene,#aero-scene-b{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;object-fit:cover;z-index:-3;pointer-events:none;
  transition:opacity .9s ease;animation:aero-drift var(--aero-drift,70s) ease-in-out infinite alternate;transform-origin:50% 60%}
@keyframes aero-drift{from{transform:scale(1.02) translate(0,0)}to{transform:scale(1.07) translate(-1.2%,-.8%)}}
#aero-veil{position:fixed;inset:0;z-index:-2;pointer-events:none;background:color-mix(in srgb,var(--aero-veil) 42%,transparent)}
/* light glass by day: Chrome's forced dark mode would turn it dark again, so the page says it's light only */
html[data-aero-light]{color-scheme:only light!important}
/* by day the scene stays bright: dark text with a white edge reads on it without a heavy veil */
html[data-aero-light] #aero-veil{background:color-mix(in srgb,var(--aero-veil) 18%,transparent)}
/* caustic light on the scene: two big copies of the tile sliding one tile along and round again, which the browser
   moves on its own (no script runs for it). Under water only, so in Aqua */
#aero-caustics{position:fixed;inset:0;z-index:-3;pointer-events:none;overflow:hidden;opacity:.34;transition:opacity .9s ease}
#aero-caustics[data-night]{opacity:.2}
#aero-caustics canvas{position:absolute;left:0;top:0;will-change:transform}
#aero-caustics .ca{animation:aero-ca var(--aero-ca-a,40s) linear infinite}
#aero-caustics .cb{animation:aero-cb var(--aero-ca-b,56s) linear infinite}
@keyframes aero-ca{from{transform:translate(0,0)}to{transform:translate(-512px,-512px)}}
@keyframes aero-cb{from{transform:translate(0,-704px)}to{transform:translate(-704px,0)}}
`;
    // the live layers carry their own style, since the front one also appears where no site sheet is loaded
    const BACK_CSS = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:-1;pointer-events:none';
    const FRONT_CSS = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483000;pointer-events:none';

    const Scene = {
        a: null, b: null, front: 'a', want: null, shown: null, cache: null, job: 0,
        mount() {
            if (this.a) return;
            for (const k of ['a', 'b']) {
                const c = document.createElement('canvas'); c.id = k === 'a' ? 'aero-scene' : 'aero-scene-b'; c.style.opacity = '0';
                c.setAttribute('aria-hidden', 'true'); de.append(c); this[k] = c;
            }
        },
        unmount() { this.job++; for (const k of ['a', 'b']) { this[k]?.remove(); this[k] = null; } this.shown = this.want = null; this.cache = null; },
        // which picture fits: the style, day or night, and the window's shape
        name() { return `${A.s.style}-${night() ? 'night' : 'day'}-${portrait() ? 'phone' : 'desk'}`; },
        async show() {
            if (!this.a) return;
            const name = this.name(), rgb = A.rgb, key = name + ':' + rgb.join(',');
            if (key === this.shown || key === this.want) return;
            this.want = key; const job = ++this.job, m = SCENES[name];
            try {
                if (!this.cache || this.cache.name !== name) this.cache = { name, e: await resourcePixels(name + '-e'), d: await resourcePixels(name + '-d') };
                if (job !== this.job) return;
                const back = this.front === 'a' ? this.b : this.a;
                back.width = m.w; back.height = m.h;
                const x = back.getContext('2d'), img = x.createImageData(m.w, m.h), STEP = 90;
                // in slices of 90 rows, a frame apart, so the page never stalls
                for (let y = 0; y < m.h; y += STEP) {
                    if (job !== this.job) return;
                    const h = Math.min(STEP, m.h - y), o = y * m.w * 4, n = h * m.w * 4;
                    aeroCompose(this.cache.e.subarray(o, o + n), this.cache.d.subarray(o, o + n), m.e, m.d, rgb, m.w, h, img.data.subarray(o, o + n), y, m.h);
                    await new Promise(r => requestAnimationFrame(r));
                }
                if (job !== this.job) return;
                x.putImageData(img, 0, 0);
                back.style.opacity = '1'; (this.front === 'a' ? this.a : this.b).style.opacity = '0';
                this.front = this.front === 'a' ? 'b' : 'a'; this.shown = key; this.want = null;
                log('scene', name);
            } catch (e) { this.want = null; log('the scene could not be drawn: ' + (e && e.message)); }
        },
    };

    /* ── drawn once at start: the glossy pointer, and liquid glass for the site bars ── */

    const Look = {
        cursor: null, liquid: null,
        make() {
            if (this.cursor) return;
            try {
                // an Aero pointer: a pale glassy arrow with a deep blue edge and a gloss down its left side
                const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
                const path = () => { x.beginPath(); x.moveTo(3, 2); x.lineTo(3, 25); x.lineTo(9, 19.5); x.lineTo(13, 29); x.lineTo(17, 27.2); x.lineTo(13, 18); x.lineTo(21, 18); x.closePath(); };
                const g = x.createLinearGradient(3, 2, 18, 28); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#cdeeff'); g.addColorStop(1, '#7cc6f4');
                x.shadowColor = 'rgba(0,30,70,.45)'; x.shadowBlur = 3; x.shadowOffsetY = 1.5; path(); x.fillStyle = g; x.fill();
                x.shadowColor = 'transparent'; x.lineWidth = 1.4; x.strokeStyle = '#1b5a98'; x.lineJoin = 'round'; path(); x.stroke();
                x.save(); path(); x.clip(); const h = x.createLinearGradient(3, 0, 11, 0); h.addColorStop(0, 'rgba(255,255,255,.95)'); h.addColorStop(1, 'rgba(255,255,255,0)');
                x.fillStyle = h; x.fillRect(3, 2, 8, 20); x.restore();
                this.cursor = `url("${c.toDataURL('image/png')}") 3 2`;
                // liquid glass: a map that pushes what's behind inward near the edges, so the bar's rim bends it like a lens
                const m = document.createElement('canvas'); m.width = m.height = 96; const mx = m.getContext('2d'), img = mx.createImageData(96, 96), b = .16;
                for (let j = 0; j < 96; j++) for (let i = 0; i < 96; i++) {
                    const u = (i + .5) / 96, v = (j + .5) / 96;
                    const sx = Math.sign(.5 - u) * Math.max(0, 1 - Math.min(u, 1 - u) / b) ** 2, sy = Math.sign(.5 - v) * Math.max(0, 1 - Math.min(v, 1 - v) / b) ** 2;
                    const o = (j * 96 + i) * 4; img.data[o] = 128 + 127 * sx; img.data[o + 1] = 128 + 127 * sy; img.data[o + 2] = 128; img.data[o + 3] = 255;
                }
                mx.putImageData(img, 0, 0);
                const svg = `<svg xmlns='http://www.w3.org/2000/svg'><filter id='lg' x='0' y='0' width='1' height='1' primitiveUnits='objectBoundingBox' color-interpolation-filters='sRGB'>`
                    + `<feImage href='${m.toDataURL('image/png')}' x='0' y='0' width='1' height='1' preserveAspectRatio='none' result='m'/>`
                    + `<feDisplacementMap in='SourceGraphic' in2='m' scale='0.05' xChannelSelector='R' yChannelSelector='G'/></filter></svg>`;
                this.liquid = `url("data:image/svg+xml,${encodeURIComponent(svg)}#lg")`;
            } catch { /* no canvas here: the system pointer and plain glass stay */ }
        },
        vars() {
            this.make();
            if (siteOn() && this.cursor) { de.style.setProperty('--aero-cursor', this.cursor); de.style.setProperty('--aero-liquid', this.liquid); }
            else { de.style.removeProperty('--aero-cursor'); de.style.removeProperty('--aero-liquid'); }
        },
    };

    /* ── caustic light: rippling sea light over the scene, and faintly over every panel ── */

    const Caustic = {
        tile: null, faint: null, loading: null, wrap: null,
        load() {
            if (this.loading) return;
            this.loading = resourceBytes('caustic').then(b => createImageBitmap(new Blob([b], { type: 'image/webp' }))).then(bmp => {
                this.tile = bmp;
                // the panels' copy: the same tile at 256px, a faint sea blue that shows on light glass and dark alike (a
                // background layer has no opacity of its own, so the faintness is in the picture)
                const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
                x.drawImage(bmp, 0, 0, 256, 256); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgba(120,205,255,.2)'; x.fillRect(0, 0, 256, 256);
                this.faint = `url("${c.toDataURL('image/png')}")`;
                if (A.on) { this.vars(); this.mount(); }
            }, e => { this.loading = null; log('the caustic light could not be loaded: ' + (e && e.message)); });
        },
        // the panels: a variable on <html> reaches every shadow root; without it the layer is empty and paused
        vars() {
            const on = A.on && A.s.caustics;
            if (on) this.load();
            if (on && this.faint) {
                if (de.style.getPropertyValue('--aero-caustic') !== this.faint) de.style.setProperty('--aero-caustic', this.faint);
                de.style.setProperty('--aero-caustic-play', 'running');
            } else { de.style.removeProperty('--aero-caustic'); de.style.removeProperty('--aero-caustic-play'); }
        },
        // the scene: only on the five sites, only where the scene is under water
        mount() {
            if (!(A.on && A.s.caustics && siteOn() && A.s.style !== 'lava' && this.tile && Scene.b)) { this.unmount(); return; }
            if (!this.wrap) {
                this.wrap = document.createElement('div'); this.wrap.id = 'aero-caustics'; this.wrap.setAttribute('aria-hidden', 'true');
                for (const k of ['ca', 'cb']) { const c = document.createElement('canvas'); c.className = k; this.wrap.append(c); }
                Scene.b.after(this.wrap); this.w = this.h = 0;
            }
            this.wrap.dataset.style = A.s.style;
            this.wrap.toggleAttribute('data-night', night());
            this.wrap.style.setProperty('--aero-ca-a', Math.round(40 / A.s.speed) + 's');
            this.wrap.style.setProperty('--aero-ca-b', Math.round(56 / A.s.speed) + 's');
            this.size();
        },
        // each copy is the window plus one tile, drawn at half size (the light is soft) and shown at full size
        size() {
            if (!this.wrap || (this.w === innerWidth && this.h === innerHeight)) return;
            this.w = innerWidth; this.h = innerHeight;
            [[this.wrap.children[0], 512], [this.wrap.children[1], 704]].forEach(([c, T]) => {
                c.width = Math.ceil((this.w + T) / 2); c.height = Math.ceil((this.h + T) / 2);
                c.style.width = (this.w + T) + 'px'; c.style.height = (this.h + T) + 'px';
                const x = c.getContext('2d'), pat = x.createPattern(this.tile, 'repeat');
                pat.setTransform(new DOMMatrix().scale(T / 2 / this.tile.width));
                x.fillStyle = pat; x.fillRect(0, 0, c.width, c.height);
            });
        },
        unmount() { this.wrap?.remove(); this.wrap = null; },
    };

    /* ── the live layer: sprites drifting behind the page, splashes and a few bubbles in front ── */

    const KINDS = {
        // weight in the mix for each style, how it moves, its size range in css px
        bubble: { lava: 5, aqua: 6, sprite: 'bubble', size: [16, 64] },
        globe: { lava: .35, aqua: 0, sprite: 'globe', size: [90, 130] },
        fish: { lava: .7, aqua: 2.6, sprite: ['fish-yellow', 'fish-clown', 'fish-tang', 'goldfish', 'fish-trigger', 'fish-angel'], size: [60, 110], fish: true },
        jelly: { lava: .3, aqua: .8, sprite: 'jelly', size: [70, 110], fish: true },
        gadget: { lava: 1.2, aqua: .5, sprite: ['player', 'phone', 'controller'], size: [70, 110], gadget: true },
        disc: { lava: .8, aqua: .3, sprite: ['cd', 'minidisc'], size: [56, 90], gadget: true },
        keepsake: { lava: .6, aqua: .4, sprite: ['butterfly', 'drop-globe', 'heart-tank', 'city-sphere'], size: [70, 120] },
        star: { lava: .8, aqua: .2, sprite: ['star', 'note'], size: [26, 48] },
        leaf: { lava: 1.4, aqua: .3, sprite: 'leaf', size: [46, 80] },
        drop: { lava: .6, aqua: 0, sprite: 'drop', size: [26, 44] },
        // glowing jellyfish lamps, by night only
        lamp: { lava: .3, aqua: .5, sprite: 'jelly-lamp', size: [80, 120], night: true },
    };
    const COUNT = { calm: 10, full: 20, max: 34 };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const Live = {
        back: null, front: null, things: [], fx: [], sparks: [], raf: 0, last: 0, dpr: 1, w: 0, h: 0, px: null, py: null,
        // full: the sprites behind the page too (the five sites); otherwise only the front layer, for splashes
        mount(full) {
            if (this.front && !!this.back === full) return;
            this.unmount();
            if (full) { this.back = document.createElement('canvas'); this.back.id = 'aero-live'; }
            this.front = document.createElement('canvas'); this.front.id = 'aero-front';
            for (const c of [this.back, this.front]) if (c) { c.setAttribute('aria-hidden', 'true'); c.style.cssText = c === this.front ? FRONT_CSS : BACK_CSS; de.append(c); }
            this.size(); if (full) this.fill();
            this.onResize = () => this.size(); addEventListener('resize', this.onResize);
            this.onVis = () => { if (!document.hidden) this.loop(); }; document.addEventListener('visibilitychange', this.onVis);
            this.onMove = e => { this.px = e.clientX; this.py = e.clientY; }; addEventListener('pointermove', this.onMove, { passive: true, capture: true });
            this.loop();
        },
        unmount() {
            cancelAnimationFrame(this.raf); this.raf = 0;
            removeEventListener('resize', this.onResize); document.removeEventListener('visibilitychange', this.onVis);
            removeEventListener('pointermove', this.onMove, { capture: true }); this.px = this.py = null; this.sparks = [];
            this.back?.remove(); this.front?.remove(); this.back = this.front = null; this.things = []; this.fx = [];
        },
        size() {
            this.dpr = Math.min(1.5, devicePixelRatio || 1); this.w = innerWidth; this.h = innerHeight;
            for (const c of [this.back, this.front]) if (c) { c.width = Math.round(this.w * this.dpr); c.height = Math.round(this.h * this.dpr); }
        },
        mix() {
            const s = A.s, out = [];
            for (const [k, v] of Object.entries(KINDS)) {
                if ((v.fish && !s.fish) || (v.gadget && !s.gadgets) || (v.night && !night())) continue;
                if (v[s.style] > 0) out.push([k, v[s.style]]);
            }
            return out;
        },
        pick() { const m = this.mix(), t = m.reduce((a, b) => a + b[1], 0); let r = Math.random() * t; for (const [k, w] of m) if ((r -= w) <= 0) return k; return m[0]?.[0]; },
        spawn(anywhere) {
            const kind = this.pick(); if (!kind) return null;
            const K = KINDS[kind], names = [].concat(K.sprite), sz = rnd(...K.size), w = this.w, h = this.h;
            const t = { kind, name: names[(Math.random() * names.length) | 0], size: sz, x: rnd(0, w), y: rnd(0, h), vx: 0, vy: 0, rot: rnd(-.4, .4), vr: 0, ph: rnd(0, 6.28), a: rnd(.75, .95) };
            if (kind === 'bubble') { t.vy = -rnd(22, 60); if (!anywhere) t.y = h + sz; }
            else if (kind === 'fish') { t.vx = (Math.random() < .5 ? -1 : 1) * rnd(40, 90); t.rot = 0; if (!anywhere) t.x = t.vx > 0 ? -sz : w + sz; }
            else if (kind === 'jelly' || kind === 'lamp') { t.vy = -rnd(8, 18); t.rot = 0; if (!anywhere) t.y = h + sz; }
            else if (kind === 'leaf' || kind === 'drop') { t.vy = rnd(14, 32) * (kind === 'drop' ? 1.8 : 1); t.vr = rnd(-.5, .5); if (!anywhere) t.y = -sz; }
            else { t.vx = rnd(-16, 16); t.vy = rnd(-10, 10); t.vr = rnd(-.12, .12); if (!anywhere) { if (Math.random() < .5) t.x = t.vx > 0 ? -sz : w + sz; else t.y = t.vy > 0 ? -sz : h + sz; } }
            sprite(t.name);
            return t;
        },
        fill() { this.things = []; const n = COUNT[A.s.density]; for (let i = 0; i < n; i++) { const t = this.spawn(true); if (t) this.things.push(t); } },
        // a ripple wherever you click on the page: two rings, no droplets, no sound
        ripple(x, y) {
            if (!A.s.splash || !this.front) return;
            this.fx.push({ ring: true, x, y, life: 0, max: .7, big: 1.5 }, { ring: true, x, y, life: -.12, max: .62, big: 1 });
            this.loop();
        },
        // a bubble you point at or click bursts into droplets
        pop(t) {
            for (let i = 0; i < 7; i++) { const a = rnd(0, 6.28), v = rnd(60, 150); this.fx.push({ x: t.x, y: t.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0, max: rnd(.35, .55), size: Math.max(5, t.size * .22) }); }
            this.fx.push({ ring: true, x: t.x, y: t.y, life: 0, max: .35, big: t.size / 46 });
            sprite('drop');
        },
        splash(x, y) {
            if (!A.s.splash || !this.front) return;
            for (let i = 0; i < 9; i++) { const a = rnd(0, 6.28), v = rnd(120, 260); this.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, life: 0, max: rnd(.5, .8), size: rnd(10, 18) }); }
            this.fx.push({ ring: true, x, y, life: 0, max: .55 });
            sprite('drop'); this.loop();
        },
        // with no sprites behind the page, the loop runs only while a splash is playing
        loop() { if (!this.raf && this.front && !document.hidden && (this.back || this.fx.length)) this.raf = requestAnimationFrame(t => this.frame(t)); },
        frame(now) {
            this.raf = 0;
            if (!this.front || document.hidden) return;
            // 30 frames a second: the sprites drift slowly enough that more frames only cost time
            if (this.last && now - this.last < 30) { this.loop(); return; }
            const dt = Math.min(.05, (now - (this.last || now)) / 1000); this.last = now;
            const sp = A.s.speed, w = this.w, h = this.h, pad = 140;
            const bx = this.back && this.back.getContext('2d');
            if (bx) { bx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); bx.clearRect(0, 0, w, h); }
            const pulse = Pulse.read();   // 0 to 1 with the song's low end, on YouTube Music while it plays
            for (let i = 0; bx && i < this.things.length; i++) {
                const t = this.things[i]; t.ph += dt * sp;
                t.x += t.vx * dt * sp; t.y += t.vy * dt * sp; t.rot += t.vr * dt * sp;
                let ox = 0, oy = 0, sc = 1;
                if (t.kind === 'bubble') {
                    ox = Math.sin(t.ph * 1.6) * 9; sc = 1 + pulse * .14;
                    if (this.px != null && Math.hypot(t.x + ox - this.px, t.y - this.py) < t.size * .5) { this.pop({ x: t.x + ox, y: t.y, size: t.size }); this.things[i] = this.spawn(false) || t; continue; }
                }
                else if (t.kind === 'fish') oy = Math.sin(t.ph * 1.1) * 12;
                else if (t.kind === 'jelly' || t.kind === 'lamp') sc = 1 + Math.sin(t.ph * 2.2) * .06;
                else if (t.kind === 'leaf') ox = Math.sin(t.ph * .9) * 28;
                if (t.x < -pad - t.size || t.x > w + pad + t.size || t.y < -pad - t.size || t.y > h + pad + t.size) { this.things[i] = this.spawn(false) || t; continue; }
                const bmp = sprites[t.name];
                if (!bmp) { sprite(t.name); continue; }
                // a star or note twinkles; a lamp throws a soft green-blue glow around itself
                bx.save(); bx.globalAlpha = t.kind === 'star' ? t.a * (.7 + .3 * Math.sin(t.ph * 3.1)) : t.a; bx.translate(t.x + ox, t.y + oy); bx.rotate(t.rot);
                if (t.kind === 'lamp') {
                    const r = t.size * (.95 + Math.sin(t.ph * 2.2) * .08 + pulse * .3), g = bx.createRadialGradient(0, -t.size * .12, 0, 0, -t.size * .12, r);
                    g.addColorStop(0, 'rgba(150,255,210,.42)'); g.addColorStop(1, 'rgba(150,255,210,0)');
                    bx.globalCompositeOperation = 'lighter'; bx.fillStyle = g; bx.fillRect(-r, -r - t.size * .12, r * 2, r * 2); bx.globalCompositeOperation = 'source-over';
                }
                bx.scale(t.kind === 'fish' && t.vx < 0 ? -sc : sc, sc);
                const s = t.size, ar = bmp.height / bmp.width; bx.drawImage(bmp, -s / 2, -s * ar / 2, s, s * ar); bx.restore();
            }
            // sparkles by day: a few four-pointed glints that bloom and fade across the scene
            if (bx && !A.night) {
                if (this.sparks.length < 6 && Math.random() < dt * 2.2) this.sparks.push({ x: rnd(0, w), y: rnd(0, h * .75), life: 0, max: rnd(.7, 1.3), size: rnd(8, 18) });
                this.sparks = this.sparks.filter(k => (k.life += dt) < k.max);
                bx.globalCompositeOperation = 'lighter';
                for (const k of this.sparks) {
                    const q = Math.sin(Math.PI * k.life / k.max), r = k.size * q;
                    const g = bx.createRadialGradient(k.x, k.y, 0, k.x, k.y, r); g.addColorStop(0, `rgba(255,255,255,${.85 * q})`); g.addColorStop(1, 'rgba(255,255,255,0)');
                    bx.fillStyle = g; bx.fillRect(k.x - r, k.y - r, r * 2, r * 2);
                    bx.fillRect(k.x - r * 2.2, k.y - .8, r * 4.4, 1.6); bx.fillRect(k.x - .8, k.y - r * 2.2, 1.6, r * 4.4);
                }
                bx.globalCompositeOperation = 'source-over';
            } else this.sparks.length = 0;
            Pulse.rim(pulse);
            const fx = this.front.getContext('2d'); fx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); fx.clearRect(0, 0, w, h);
            const drop = sprites.drop;
            this.fx = this.fx.filter(f => (f.life += dt) < f.max);   // a ring can start a moment late (life below 0)
            for (const f of this.fx) {
                const k = f.life / f.max;
                if (f.ring) { if (k < 0) continue; const b = f.big || 1; fx.globalAlpha = (1 - k) * .8; fx.strokeStyle = '#fff'; fx.lineWidth = 2.5 * (1 - k) + .5; fx.beginPath(); fx.ellipse(f.x, f.y, (8 + k * 46) * b, (4 + k * 20) * b, 0, 0, 6.283); fx.stroke(); continue; }
                f.vy += 520 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
                fx.globalAlpha = 1 - k;
                if (drop) fx.drawImage(drop, f.x - f.size / 2, f.y - f.size * .6, f.size, f.size * 1.2);
                else { fx.fillStyle = 'rgba(220,245,255,.9)'; fx.beginPath(); fx.arc(f.x, f.y, f.size / 4, 0, 6.283); fx.fill(); }
            }
            fx.globalAlpha = 1;
            if (!this.fx.length && !this.back) this.last = 0;
            this.loop();
        },
    };

    /* ── the music pulse: YouTube Music's song, felt in the bubbles and the panel rims ── */

    // It listens to a copy of the song (captureStream), so the sound you hear is never routed through it and can't be
    // cut off by it. Only on YouTube Music, only while the setting is on.
    const Pulse = {
        ctx: null, src: null, an: null, data: null, el: null, v: 0, sent: -1, at: 0,
        attach() {
            if (SITE !== 'ytm' || !A.s.pulse) return;
            const v = document.querySelector('video');
            if (!v || v === this.el || !v.captureStream) return;
            try {
                const st = v.captureStream(); if (!st.getAudioTracks().length) return;
                this.ctx = this.ctx || new AudioContext();
                try { this.src?.disconnect(); } catch {}
                this.src = this.ctx.createMediaStreamSource(st); this.an = this.ctx.createAnalyser(); this.an.fftSize = 256; this.an.smoothingTimeConstant = .6;
                this.src.connect(this.an); this.data = new Uint8Array(this.an.frequencyBinCount); this.el = v;
            } catch { this.el = v; /* this video can't be listened to: no pulse, nothing else changes */ }
        },
        read() {
            if (!this.an || !A.s.pulse || !this.el || this.el.paused) { this.v *= .85; return this.v < .01 ? 0 : this.v; }
            if (this.ctx.state === 'suspended') return this.v;
            this.an.getByteFrequencyData(this.data);
            let e = 0; for (let i = 1; i < 7; i++) e += this.data[i];
            e = Math.max(0, e / (6 * 255) - .35) / .65;                     // the kick and the bass, above a floor
            this.v = Math.max(e, this.v * .82); return this.v;
        },
        // the panel rims: a variable on <html>, changed at most 8 times a second and only when it moves
        rim(v) {
            const now = performance.now(); if (now - this.at < 125) return;
            const q = Math.round(v * 10) / 10; if (q === this.sent) return;
            this.at = now; this.sent = q;
            if (q) de.style.setProperty('--aero-pulse', String(q)); else de.style.removeProperty('--aero-pulse');
        },
        stop() { try { this.src?.disconnect(); this.ctx?.close(); } catch {} this.ctx = this.src = this.an = this.el = null; this.v = 0; this.sent = -1; },
    };

    /* ── sounds: soft glass and bubble sounds, made on the spot (no audio files) ── */

    const Sound = {
        ctx: null,
        play(kind) {
            const s = A.s; if (!s.sound || !s.volume) return;
            try {
                this.ctx = this.ctx || new AudioContext();
                if (this.ctx.state === 'suspended') this.ctx.resume();
                const c = this.ctx, t = c.currentTime, vol = (s.volume / 100) * .28, out = c.createGain(); out.gain.value = vol; out.connect(c.destination);
                const tone = (type, f0, f1, len, peak, at = 0) => {
                    const o = c.createOscillator(), g = c.createGain(); o.type = type;
                    o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + len * .7);
                    g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(peak, t + at + .008); g.gain.exponentialRampToValueAtTime(.0001, t + at + len);
                    o.connect(g); g.connect(out); o.start(t + at); o.stop(t + at + len + .02);
                };
                if (kind === 'bloop') { tone('sine', 360, 880, .14, .9); tone('sine', 600, 1300, .09, .35, .05); }
                else if (kind === 'tink') { tone('triangle', 1760, 1700, .28, .5); tone('sine', 2637, 2600, .22, .25, .01); }
                else { tone('sine', 220, 520, .18, .8); }
            } catch { /* no sound on this page: nothing to do */ }
        },
        stop() { try { this.ctx?.close(); } catch {} this.ctx = null; },
    };

    // a click on any script's control: a splash where it landed and a sound for the kind of control
    function onPress(e) {
        if (!A.on) return;
        if (Pulse.ctx && Pulse.ctx.state === 'suspended') Pulse.ctx.resume().catch(() => {});
        Pulse.attach();
        const path = e.composedPath ? e.composedPath() : [];
        for (const el of path) {
            const g = el && el.getAttribute && el.getAttribute('data-gw');
            if (!g) continue;
            const p = g.split(' ');
            if (p.includes('switch') || p.includes('lava-button')) Sound.play('bloop');
            else if (p.includes('segment') || p.includes('tab')) Sound.play('tink');
            else if (p.includes('button') || p.includes('launcher') || p.includes('close') || p.includes('mode')) Sound.play('soft');
            else continue;
            Live.splash(e.clientX, e.clientY);
            return;
        }
        // anywhere else on a restyled site: a ripple where you clicked, and any bubble under it pops
        if (siteOn()) {
            Live.px = e.clientX; Live.py = e.clientY; Live.ripple(e.clientX, e.clientY);
        }
    }

    /* ── turning it on and off ── */

    function siteOn() { return !!SITE && A.s.site; }
    // Aero Bubble's own panel keeps the house glass, so its settings read the same whatever the look
    function setSkip() {
        const v = ['aero-bubble'].concat(A.s.skip).join(' ');
        if (v) { de.setAttribute('data-gw-skip', v); A.skipSet = true; } else if (A.skipSet) { de.removeAttribute('data-gw-skip'); A.skipSet = false; }
    }
    function start(s) {
        A.s = s; A.art = artColour();
        if (!A.on) {
            A.on = true;
            A.sheet = document.getElementById('gw-addon-sheet') || document.createElement('style');
            A.sheet.id = 'gw-addon-sheet'; A.sheet.textContent = SHEET; (document.head || de).append(A.sheet);
            de.setAttribute('data-gw-addon', String(++A.gen));
            // art colours arrive on <html>, and the page's light or dark can change; both are cheap to watch there
            A.mo = new MutationObserver(() => { const c = artColour(); if (String(c) !== String(A.art)) { A.art = c; refresh(); } });
            A.mo.observe(de, { attributes: true });
            // the site can switch its own light or dark; checked every 3 seconds, cheap
            A.tick = setInterval(() => { if (de.style.getPropertyValue('--aero-veil') !== veil() || A.night !== night()) refresh(); if (A.s.pulse) Pulse.attach(); else if (Pulse.ctx) Pulse.stop(); }, 3000);
            // Time of day set to Device follows the device as it changes
            A.mq = matchMedia('(prefers-color-scheme: dark)'); A.onScheme = () => { if (A.s.time === 'auto') refresh(); }; A.mq.addEventListener('change', A.onScheme);
            document.addEventListener('pointerdown', onPress, true);
            A.onResize = () => { clearTimeout(A.rs); A.rs = setTimeout(() => { Scene.show(); Caustic.size(); }, 400); }; addEventListener('resize', A.onResize);
        }
        setSkip(); refresh();
    }
    function refresh() {
        setVars();
        if (siteOn()) {
            de.setAttribute('data-aero-site', SITE);
            if (lightUI()) de.setAttribute('data-aero-light', ''); else de.removeAttribute('data-aero-light');
            if (!A.siteStyle) { A.siteStyle = document.createElement('style'); A.siteStyle.id = 'aero-site'; (document.head || de).append(A.siteStyle); }
            const css = SCENE_CSS + '\n' + SITE_COMMON + (SITE === 'ytm' || SITE === 'youtube' ? MEDIA_CSS : '') + SITE_CSS[SITE];
            if (A.siteStyle.textContent !== css) A.siteStyle.textContent = css;
            de.style.setProperty('--aero-drift', Math.round(70 / A.s.speed) + 's');
            if (!A.veil) { A.veil = document.createElement('div'); A.veil.id = 'aero-veil'; A.veil.setAttribute('aria-hidden', 'true'); de.append(A.veil); }
            Scene.mount(); Scene.show(); Caustic.mount();
            const sig = [A.s.style, A.s.density, A.s.fish, A.s.gadgets, night()].join();
            if (!Live.back) { Live.mount(true); Live.sig = sig; } else if (Live.sig !== sig) { Live.sig = sig; Live.fill(); }
        } else {
            de.removeAttribute('data-aero-site'); de.removeAttribute('data-aero-light'); de.style.removeProperty('--aero-drift');
            A.siteStyle?.remove(); A.siteStyle = null; A.veil?.remove(); A.veil = null;
            Caustic.unmount(); Scene.unmount();
            // splashes still answer the panels' controls off the five sites: a front layer only
            if (A.s.splash) Live.mount(false); else Live.unmount();
        }
    }
    function stop() {
        if (!A.on) return;
        A.on = false;
        document.removeEventListener('pointerdown', onPress, true); removeEventListener('resize', A.onResize); clearTimeout(A.rs);
        A.mo?.disconnect(); A.mo = null; clearInterval(A.tick); A.mq?.removeEventListener('change', A.onScheme);
        de.removeAttribute('data-gw-addon'); if (A.skipSet) { de.removeAttribute('data-gw-skip'); A.skipSet = false; }
        de.removeAttribute('data-aero-site'); de.removeAttribute('data-aero-light');
        for (const v of VARS.concat('--aero-drift')) de.style.removeProperty(v);
        A.sheet?.remove(); A.sheet = null; A.siteStyle?.remove(); A.siteStyle = null; A.veil?.remove(); A.veil = null;
        Caustic.unmount(); Scene.unmount(); Live.unmount(); Sound.stop(); Pulse.stop();
    }

    // The script's own work. start() runs once on page load; apply() runs on load and whenever a
    // setting changes (in this tab or any other). status() is the chip on the context line.
    const FEATURES = {
        start() {
            // scripts list themselves as they load; the Scripts tab follows
            new MutationObserver(() => { if (ui.panel && ui.tab === 1) ui.render(); }).observe(de, { attributes: true, attributeFilter: ['data-gw-scripts'] });
        },
        apply(s) {
            const on = s.enabled && !s.offSites.includes(HOST);
            if (on) start(s); else stop();
            log('settings', s);
        },
        status(s) {
            return !s.enabled ? 'Off' : s.offSites.includes(HOST) ? 'Off here' : 'On';
        },
    };

    /* ───────────────────────── panel ───────────────────────── */

    const SVGNS = 'http://www.w3.org/2000/svg';
    function icon(paths, size = 14, sw = 2) {
        const s = document.createElementNS(SVGNS, 'svg');
        for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
        for (const d of [].concat(paths)) { const p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', d); s.append(p); }
        return s;
    }
    const ICONS = {
        close: ['M6 6l12 12', 'M18 6 6 18'],
        chev: ['m6 9 6 6 6-6'],
        sun: ['M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7', 'M12 2.5v2', 'M12 19.5v2', 'M2.5 12h2', 'M19.5 12h2', 'M5.3 5.3l1.4 1.4', 'M17.3 17.3l1.4 1.4', 'M5.3 18.7l1.4-1.4', 'M17.3 6.7l1.4-1.4'],
        moon: ['M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6Z'],
    };
    function gwAddon(name, parts, pageParts) {   // glassware:addon (lets an add-on such as Aero Bubble restyle this script, stamped by tools/frame.py)
        // Nothing happens until an add-on is installed: the script lists itself on <html data-gw-scripts> and watches one
        // attribute. While an add-on is on (<html data-gw-addon>, and this script not in data-gw-skip), its sheet
        // (<style id="gw-addon-sheet">) is copied into every root this script registers (its shadow roots), and the parts it
        // names are tagged data-gw="<part>": `parts` inside those roots, `pageParts` in the page (checked once a second).
        // Turned off, the copies and the tags go at once. Colours the script reports go on <html data-gw-art-<name>>.
        const roots = [], tagged = new Set(), FILTER = ['class', 'aria-checked', 'aria-selected', 'aria-pressed', 'hidden'];
        let de = null, mo = null, queued = false, tick = 0;
        const on = () => !!de && de.hasAttribute('data-gw-addon') && !(de.getAttribute('data-gw-skip') || '').split(' ').includes(name);
        const tag = () => {
            queued = false;
            const want = new Map(), add = (e, k) => want.set(e, (want.get(e) || []).concat(k));
            if (on()) {
                for (const r of roots) for (const k in parts || {}) { if (r.matches && r.matches(parts[k])) add(r, k); for (const e of r.querySelectorAll(parts[k])) add(e, k); }
                for (const k in pageParts || {}) for (const e of document.querySelectorAll(pageParts[k])) add(e, k);
            }
            for (const e of tagged) if (!want.has(e)) { e.removeAttribute('data-gw'); tagged.delete(e); }
            for (const [e, ks] of want) { const v = ks.join(' '); if (e.getAttribute('data-gw') !== v) e.setAttribute('data-gw', v); tagged.add(e); }
        };
        const queue = () => { if (!queued) { queued = true; requestAnimationFrame(tag); } };
        const sync = () => {
            for (let i = roots.length - 1; i >= 0; i--) if (roots[i].nodeType === 1 && !roots[i].isConnected) roots.splice(i, 1);
            const sheet = on() ? document.getElementById('gw-addon-sheet') : null, css = sheet ? sheet.textContent : '';
            for (const r of roots) {
                if (r.nodeType !== 11) continue;
                let s = r.querySelector('style[data-gw-addon]');
                if (!sheet) { if (s) s.remove(); continue; }
                if (!s) { s = document.createElement('style'); s.setAttribute('data-gw-addon', ''); }
                if (s.textContent !== css) s.textContent = css;
                if (s !== r.lastElementChild) r.append(s);
            }
            if (sheet && !mo) { mo = new MutationObserver(queue); for (const r of roots) mo.observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: FILTER }); if (pageParts) tick = setInterval(queue, 1000); }
            if (!sheet && mo) { mo.disconnect(); mo = null; clearInterval(tick); }
            tag();
        };
        // at document-start there may be no <html> yet: list the script and start watching once there is
        const start = () => {
            de = document.documentElement;
            const listed = (de.getAttribute('data-gw-scripts') || '').split(' ').filter(Boolean);
            if (!listed.includes(name)) de.setAttribute('data-gw-scripts', listed.concat(name).join(' '));
            new MutationObserver(sync).observe(de, { attributes: true, attributeFilter: ['data-gw-addon', 'data-gw-skip'] });
            sync();
        };
        if (document.documentElement) start();
        else { const wait = new MutationObserver(() => { if (document.documentElement) { wait.disconnect(); start(); } }); wait.observe(document, { childList: true }); }
        return {
            root(r) { if (!r || roots.includes(r)) return; roots.push(r); if (mo) mo.observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: FILTER }); if (de) sync(); },
            art(cols) {
                const v = (cols || []).filter(c => c && c.length >= 3).map(c => c.slice(0, 3).map(n => Math.round(n)).join(',')).join(' '), k = 'data-gw-art-' + name;
                if (!de) return;
                if (!v) de.removeAttribute(k); else if (de.getAttribute(k) !== v) de.setAttribute(k, v);
            },
        };
    }   // glassware:addon end
    function gwCloseIcon() {   // glassware:icon (the close button's ×, stamped by tools/frame.py)
        const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
        for (const [k, v] of [['viewBox', '0 0 24 24'], ['width', '13'], ['height', '13'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2.2'], ['stroke-linecap', 'round'], ['aria-hidden', 'true']]) s.setAttribute(k, v);
        for (const d of ['M6 6l12 12', 'M18 6 6 18']) { const q = document.createElementNS(NS, 'path'); q.setAttribute('d', d); s.append(q); }
        return s;
    }   // glassware:icon end
    function gwSheetGestures(sheet, grip, close, wall) {   // glassware:sheet (a phone sheet's touch handling, stamped by tools/frame.py)
        // Touches inside the sheet stay inside: none reach the page behind (wall: where they stop, the shadow
        // host when there is one, so the panel's own listeners still hear them). Pull the handle or the
        // header (grip: a selector, or a test of the touched element) down and the sheet follows the finger; let go past 90px, or flick, and
        // it closes; any shorter and it springs back. Buttons and switches in the header still just tap.
        for (const t of ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'click']) (wall || sheet).addEventListener(t, e => e.stopPropagation());
        let y0 = null, t0 = 0, dy = 0;
        const isGrip = typeof grip === 'function' ? grip : t => !!t.closest(grip);
        sheet.addEventListener('touchstart', e => {
            const t = e.target;
            if (e.touches.length !== 1 || !t.closest || !isGrip(t) || t.closest('button,input,select,textarea,a,label,[role="tab"],[role="switch"]')) return;
            y0 = e.touches[0].clientY; t0 = Date.now(); dy = 0; sheet.style.transition = 'none';
        }, { passive: true });
        sheet.addEventListener('touchmove', e => {
            if (y0 === null) return;
            dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = dy ? 'translateY(' + dy + 'px)' : '';
            if (dy > 4 && e.cancelable) e.preventDefault();   // the page mustn't scroll or pull-to-refresh underneath
        }, { passive: false });
        const end = () => {
            if (y0 === null) return;
            const flick = dy > 30 && dy / Math.max(1, Date.now() - t0) > 0.6; y0 = null;
            sheet.style.transition = 'transform .2s ease';
            if (dy > 90 || flick) { sheet.style.transform = 'translateY(100%)'; setTimeout(() => { close(); sheet.style.transform = ''; sheet.style.transition = ''; }, 180); }
            else sheet.style.transform = '';
        };
        sheet.addEventListener('touchend', end); sheet.addEventListener('touchcancel', end);
    }   // glassware:sheet end
    function h(tag, attrs, ...kids) {
        const el = document.createElement(tag);
        for (const [k, v] of Object.entries(attrs || {})) {
            if (v == null || v === false) continue;
            if (k === 'class') el.className = v;
            else if (k === 'text') el.textContent = v;
            else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
            else el.setAttribute(k, v === true ? '' : v);
        }
        for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
        return el;
    }
    const toggle = (on, onclick, label) => h('button', { class: 'sw', role: 'switch', 'aria-checked': String(!!on), 'aria-label': label, onclick });

    const isDark = () => S.settings.appearance === 'dark' || (S.settings.appearance === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);

    // The glass recipe (tools/lib/tokens.json, filled in by tools/new_script.py): only neutrals swap between
    // light and dark; accents stay.
    const CSS = `
:host{all:initial}
*{box-sizing:border-box;margin:0}
[hidden]{display:none!important}
.panel{
  --a:${APP.accent};--a-rgb:${APP.rgb};--on:${APP.on};--ink:${APP.ink};
  --glass:rgba(255,255,255,.84);--solid:rgb(250,250,252);--text:#1d1d1f;--sub:rgba(29,29,31,.64);--line:rgba(0,0,0,.07);
  --edge:rgba(255,255,255,.8);--hl:#fff;--drop:rgba(0,0,0,.34);--ctl:rgba(0,0,0,.055);--ctl-hi:rgba(0,0,0,.1);--sw-off:rgba(0,0,0,.13);
  --field:rgba(255,255,255,.6);--field-hi:#fff;--knob:#fff;
  --mono:"SF Mono",ui-monospace,"Cascadia Code","JetBrains Mono",Consolas,monospace;
  position:fixed;top:16px;right:16px;z-index:2147483647;width:400px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);
  display:flex;flex-direction:column;overflow:hidden;border-radius:22px;
  font:13px/1.35 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Inter,system-ui,sans-serif;
  color:var(--text);text-align:left;white-space:normal;letter-spacing:normal;
  background:radial-gradient(120% 40% at 0% 0%,rgba(var(--a-rgb),.18),transparent 70%),var(--glass);
  backdrop-filter:blur(28px) saturate(170%);-webkit-backdrop-filter:blur(28px) saturate(170%);
  border:1px solid var(--edge);
  box-shadow:0 0 0 .5px rgba(var(--a-rgb),.4),0 28px 64px -18px var(--drop),inset 0 1px 0 var(--hl);
  animation:in .18s cubic-bezier(.2,.8,.2,1)}
.panel[data-theme=dark]{--glass:rgba(22,22,28,.8);--solid:rgb(28,28,34);--text:#f2f2f5;--sub:rgba(235,235,245,.62);--line:rgba(255,255,255,.09);
  --edge:rgba(255,255,255,.12);--hl:rgba(255,255,255,.1);--drop:rgba(0,0,0,.6);--ctl:rgba(255,255,255,.08);--ctl-hi:rgba(255,255,255,.14);
  --sw-off:rgba(255,255,255,.2);--field:rgba(255,255,255,.06);--field-hi:rgba(255,255,255,.12);--knob:#55555f;--ink:${APP.inkDark};color-scheme:dark}
@keyframes in{from{opacity:0;transform:translateY(-6px) scale(.98)}}
button,input{font:inherit;color:inherit}
button{cursor:pointer}
.top{flex:none}
.body{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:none}
.body::-webkit-scrollbar{display:none}
.grab{display:none}
.head{display:flex;align-items:center;gap:11px;padding:18px 18px 4px}
.logo{position:relative;flex:none;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;color:#fff;overflow:hidden;
  background:linear-gradient(145deg,color-mix(in srgb,var(--a) 72%,#0b0b16),color-mix(in srgb,var(--a) 40%,#0b0b16));
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.3),0 4px 16px -4px rgba(var(--a-rgb),.95)}
.logo-img{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;display:block}
.nm{min-width:0}
.title{font-weight:650;font-size:16px;letter-spacing:-.015em}
.tag{font-size:12px;color:var(--sub)}
/* glassware:frame start: shared controls, stamped by tools/frame.py; edit them there */
.panel .mode{position:relative;flex:none;display:flex;align-items:center;justify-content:space-between;width:50px;height:28px;margin:0 0 0 auto;padding:0 7px;border:0;border-radius:14px;background:var(--ctl);color:var(--sub);cursor:pointer;box-sizing:border-box;min-width:0;min-height:0;max-height:none;line-height:1;text-transform:none;letter-spacing:normal}
.panel .mode svg{position:relative;z-index:1;flex:none;display:block;width:13px;height:13px;transition:color .18s}
.panel .mode .knob{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:var(--knob);box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .2s cubic-bezier(.3,.7,.3,1)}
.panel[data-theme=dark] .mode .knob{transform:translateX(22px)}
.panel .mode .sun,.panel[data-theme=dark] .mode .moon{color:var(--text)}
.panel[data-theme=dark] .mode .sun{color:var(--sub)}
.panel .x{flex:none;display:grid;place-items:center;width:28px;height:28px;margin:0 0 0 -3px;padding:0;border:0;border-radius:50%;background:var(--ctl);color:var(--sub);cursor:pointer;box-sizing:border-box;min-width:0;min-height:0;max-height:none;line-height:1;text-transform:none;letter-spacing:normal}
.panel .x:hover{background:var(--ctl-hi);color:var(--text)}
.panel .sw{flex:none;position:relative;width:40px;height:24px;margin:0;padding:0;border:0;border-radius:12px;background:var(--sw-off);cursor:pointer;transition:background .18s;box-sizing:border-box;min-width:0;min-height:0;max-height:none;line-height:1;text-transform:none;letter-spacing:normal}
.panel .sw::after{content:"";position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .18s cubic-bezier(.3,.7,.3,1)}
.panel .sw[aria-checked=true]{background:var(--a);box-shadow:0 0 12px -2px color-mix(in srgb,var(--a) 70%,transparent)}
.panel .sw[aria-checked=true]::after{transform:translateX(16px)}
.panel .mode:focus-visible,.panel .x:focus-visible,.panel .sw:focus-visible{outline:2px solid var(--a);outline-offset:2px}
@media (max-width:600px){.panel .x{flex:none;display:grid;place-items:center;width:36px;height:36px;margin:0 0 0 -3px;padding:0;border:0;border-radius:50%;background:var(--ctl);color:var(--sub);cursor:pointer;box-sizing:border-box;min-width:0;min-height:0;max-height:none;line-height:1;text-transform:none;letter-spacing:normal}.panel .x:hover{background:var(--ctl-hi);color:var(--text)}.panel .sw{flex:none;position:relative;width:46px;height:28px;margin:0;padding:0;border:0;border-radius:14px;background:var(--sw-off);cursor:pointer;transition:background .18s;box-sizing:border-box;min-width:0;min-height:0;max-height:none;line-height:1;text-transform:none;letter-spacing:normal}.panel .sw::after{content:"";position:absolute;top:2px;left:2px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .18s cubic-bezier(.3,.7,.3,1)}.panel .sw[aria-checked=true]{background:var(--a);box-shadow:0 0 12px -2px color-mix(in srgb,var(--a) 70%,transparent)}.panel .sw[aria-checked=true]::after{transform:translateX(18px)}.panel .mode:focus-visible,.panel .x:focus-visible,.panel .sw:focus-visible{outline:2px solid var(--a);outline-offset:2px}}
/* glassware:frame end */
.ctx{display:flex;align-items:center;gap:8px;padding:6px 16px 12px;font:12px var(--mono);color:var(--sub)}
.ctx b{color:var(--text);font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pill{font:600 9.5px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;padding:4px 7px;border-radius:6px;background:var(--ctl);color:var(--sub);white-space:nowrap}
.pill.on{background:rgba(var(--a-rgb),.16);color:var(--ink)}
.tabs{display:flex;gap:2px;margin:0 14px 10px;padding:3px;border-radius:12px;background:var(--ctl)}
.tabs button{flex:1;min-width:0;border:0;background:none;padding:7px 4px;border-radius:9px;font-size:12.5px;font-weight:500;color:var(--sub)}
.tabs button.on{background:var(--field-hi);color:var(--text);box-shadow:0 1px 4px rgba(0,0,0,.12)}
.card{margin:0 14px 8px;padding:12px 14px;border-radius:16px;background:rgba(var(--a-rgb),.09);border:1px solid rgba(var(--a-rgb),.22)}
.sec{padding:13px 16px;border-top:1px solid var(--line)}
.card+.sec{border-top:0}
.label{display:flex;align-items:center;gap:7px;font:600 10.5px/1 var(--mono);letter-spacing:.16em;text-transform:uppercase;color:var(--ink);margin-bottom:10px}
.label::before{content:"";width:5px;height:5px;transform:rotate(45deg);background:var(--ink);box-shadow:0 0 6px rgba(var(--a-rgb),.9)}
.row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:30px}
.row+.row,.row+.fold,.fold+.row,.fold+.fold{margin-top:10px}
.tx{min-width:0}
.t{font-weight:500}
.d,.cnt{font-size:11.5px;color:var(--sub);margin-top:1px}
.cnt{color:var(--ink)}
.off .t,.off .d{opacity:.5}
.seg{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);padding:2px;border-radius:10px;background:var(--ctl);flex:none}
.seg.wide{grid-auto-flow:row;grid-template-columns:repeat(var(--cols,4),minmax(0,1fr));margin-top:8px}
.seg button{border:0;background:none;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:500;color:var(--sub);transition:background .15s,color .15s}
.seg button.on{background:var(--a);color:var(--on);box-shadow:0 1px 4px rgba(0,0,0,.14),0 0 14px -4px rgba(var(--a-rgb),.8)}
.pick{flex:none;display:inline-flex;align-items:center;gap:4px;height:26px;padding:0 8px 0 10px;border:0;border-radius:13px;background:var(--ctl);font-size:12px;font-weight:500}
.pick[aria-expanded=true] svg{transform:rotate(180deg)}
.slide{display:flex;align-items:center;gap:8px;margin-top:8px}
.slide input[type=range]{flex:1;accent-color:var(--a)}
.num{width:58px;height:28px;padding:0 6px;border-radius:8px;border:1px solid var(--line);background:var(--field);font:12px var(--mono);text-align:right;color:var(--text)}
.sw:focus-visible,.seg button:focus-visible,.pick:focus-visible,.tabs button:focus-visible{outline:2px solid var(--a);outline-offset:2px}
.list{margin-top:10px}
.foot{flex:none;padding:10px 16px 12px;border-top:1px solid var(--line);font-size:11px;color:var(--sub);text-align:center}
@media (max-width:600px){
  .panel{top:auto;right:0;left:0;bottom:0;width:100%;max-width:none;max-height:86vh;max-height:86dvh;border-radius:24px 24px 0 0;border-bottom:0;
    padding-bottom:env(safe-area-inset-bottom);animation:up .22s cubic-bezier(.2,.8,.2,1)}
  .grab{display:block;width:38px;height:5px;border-radius:3px;background:var(--sw-off);margin:8px auto 0}
  .head{padding-top:10px}
  .row{min-height:36px}
  @keyframes up{from{transform:translateY(30px);opacity:0}}
}
`;

    const ui = {
        host: null, root: null, panel: null, tab: 0, open_: new Set(),

        toggle() { this.host ? this.close() : this.open(); },
        open() {
            if (this.host) return;
            this.host = document.createElement(APP.slug + '-panel');
            this.root = this.host.attachShadow({ mode: 'closed' });
            ADDON.root(this.root);
            this.root.append(h('style', { text: CSS }));
            this.panel = h('div', { class: 'panel', role: 'dialog', 'aria-label': APP.name });
            this.root.append(this.panel);
            // clicks and keys inside the panel never reach the site
            for (const t of ['click', 'mousedown', 'pointerdown', 'keydown', 'keyup', 'keypress', 'wheel', 'touchstart'])
                this.host.addEventListener(t, e => { e.stopPropagation(); if (t === 'keydown' && e.key === 'Escape') this.close(); });
            // on a phone (a bottom sheet): touches stay inside, and pulling the handle or the header down closes it
            if (matchMedia('(pointer: coarse)').matches) gwSheetGestures(this.panel, '.grab, .head', () => this.close(), this.host);
            this.esc = e => { if (e.key === 'Escape') this.close(); };
            document.addEventListener('keydown', this.esc, true);
            document.documentElement.append(this.host);
            this.render();
        },
        close() {
            if (!this.host) return;
            document.removeEventListener('keydown', this.esc, true);
            this.host.remove(); this.host = this.root = this.panel = null;
        },
        render() {
            if (!this.panel) return;
            const s = S.settings, scroll = this.panel.querySelector('.body')?.scrollTop || 0;
            // someone typing in a field keeps it through a redraw: the new copy gets the focus, the text, the caret and the selection
            const was = this.root && this.root.activeElement, key = e => e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.className;
            const keep = was && (was.tagName === 'TEXTAREA' || (was.tagName === 'INPUT' && !/^(range|checkbox|radio|button|file)$/.test(was.type)))
                ? { key: key(was), value: was.value, start: was.selectionStart, end: was.selectionEnd, dir: was.selectionDirection, top: was.scrollTop } : null;
            this.panel.dataset.theme = isDark() ? 'dark' : 'light';
            const tile = h('div', { class: 'logo' }, h('span', { text: APP.name[0] }), h('img', { class: 'logo-img', src: ICON_SRC, alt: '', onerror: e => e.target.remove() }));
            const mode = h('button', { class: 'mode', role: 'switch', 'aria-checked': String(isDark()), 'aria-label': 'Dark mode', title: 'Light or dark',
                onclick: () => save({ appearance: isDark() ? 'light' : 'dark' }) },
                h('span', { class: 'mi sun' }, icon(ICONS.sun, 13)), h('span', { class: 'mi moon' }, icon(ICONS.moon, 12)), h('span', { class: 'knob' }));
            const top = h('div', { class: 'top' },
                h('div', { class: 'grab' }),
                h('div', { class: 'head' }, tile, h('div', { class: 'nm' }, h('div', { class: 'title', text: APP.name }), h('div', { class: 'tag', text: APP.tagline })),
                    mode, h('button', { class: 'x', 'aria-label': 'Close', onclick: () => this.close() }, gwCloseIcon())),
                h('div', { class: 'ctx' }, h('b', { text: HOST || 'this page' }), h('span', { class: 'pill' + (s.enabled ? ' on' : ''), text: FEATURES.status(s) })),
                APP.tabs.length ? h('div', { class: 'tabs', role: 'tablist' }, APP.tabs.map((t, i) =>
                    h('button', { class: i === this.tab ? 'on' : null, role: 'tab', 'aria-selected': String(i === this.tab), text: t, onclick: () => { this.tab = i; this.render(); } }))) : null);
            const body = h('div', { class: 'body' }, this.page());
            // a phone's narrow sheet has no room for the last part (CLAUDE.md: Footer)
            const foot = h('div', { class: 'foot', text: `Open from the Tampermonkey menu · v${VERSION}` + (matchMedia('(max-width: 420px)').matches ? '' : ' · live in every tab') });
            this.panel.replaceChildren(top, body, foot);
            body.scrollTop = scroll;
            const again = keep && [...body.querySelectorAll('textarea,input')].find(e => e.tagName === was.tagName && key(e) === keep.key);
            if (again) {
                if (again.value !== keep.value) again.value = keep.value;
                again.focus({ preventScroll: true });
                try { again.setSelectionRange(keep.start, keep.end, keep.dir); } catch {}   // number boxes have no caret to restore
                again.scrollTop = keep.top;
            }
        },
        // The tab holding the script's own settings: the last tab, or the only page.
        own() { return APP.tabs.length ? this.tab === APP.tabs.length - 1 : true; },
        page() {
            const s = S.settings, out = [], tabName = APP.tabs[this.tab];
            if (APP.master && this.tab === 0) out.push(h('div', { class: 'card' }, h('div', { class: 'row' },
                h('div', { class: 'tx' }, h('div', { class: 't', text: APP.name }),
                    h('div', { class: 'd', text: s.enabled ? 'Everything is on. Turn off to stop every feature at once.' : 'Everything is off. Your settings are kept.' })),
                toggle(s.enabled, () => save({ enabled: !s.enabled }), 'Turn ' + APP.name + ' on or off'))));
            // with the main switch off, the features fold away and only Appearance and Troubleshooting stay
            for (const sec of APP.master && !s.enabled ? [] : APP.sections) {
                if (APP.tabs.length && sec.tab !== tabName) continue;
                if (sec.title === 'Sites') out.push(this.scripts());
                const rows = sec.title === 'Sites' ? [this.row('On this site', 'When off, nothing changes on ' + (HOST || 'this page'),
                    toggle(!s.offSites.includes(HOST), () => save({ offSites: s.offSites.includes(HOST) ? s.offSites.filter(x => x !== HOST) : s.offSites.concat(HOST) }), 'On this site'))] : [];
                out.push(h('div', { class: 'sec' }, h('div', { class: 'label', text: sec.title }), rows, sec.rows.map(r => this.control(r))));
            }
            if (this.own()) {
                out.push(h('div', { class: 'sec' }, h('div', { class: 'label', text: 'Appearance' }),
                    this.row('Match my device', 'Light or dark, following your device. The switch at the top picks one instead.',
                        toggle(s.appearance === 'auto', () => save({ appearance: s.appearance === 'auto' ? (isDark() ? 'dark' : 'light') : 'auto' }), 'Match my device'))));
                out.push(h('div', { class: 'sec' }, h('div', { class: 'label', text: 'Troubleshooting' }),
                    this.row('Log to the console', 'Lines start with [' + APP.slug + ']', toggle(s.log, () => save({ log: !s.log }), 'Log to the console'))));
            }
            return out;
        },
        // the Glassware scripts on this page, each with a switch: off leaves that script's own look
        scripts() {
            const s = S.settings, listed = (de.getAttribute('data-gw-scripts') || '').split(' ').filter(x => /^[a-z0-9-]+$/.test(x) && x !== 'aero-bubble');
            const rows = listed.map(slug => this.row(nameOf(slug), null,
                toggle(!s.skip.includes(slug), () => save({ skip: s.skip.includes(slug) ? s.skip.filter(x => x !== slug) : s.skip.concat(slug) }), 'Restyle ' + nameOf(slug))));
            return h('div', { class: 'sec' }, h('div', { class: 'label', text: 'Scripts' }),
                h('div', { class: 'd', text: rows.length ? 'Switch one off to keep its own look.' : 'No Glassware scripts on this page yet.' }),
                rows.length ? h('div', { class: 'list' }, rows) : null);
        },
        row(title, desc, control, off) {
            return h('div', { class: 'row' + (off ? ' off' : '') }, h('div', { class: 'tx' }, h('div', { class: 't', text: title }), desc ? h('div', { class: 'd', text: desc }) : null), control);
        },
        control(r) {
            const s = S.settings, off = APP.master && !s.enabled;
            if (r.type === 'toggle') {
                const row = this.row(r.title, r.desc, toggle(s[r.key], () => save({ [r.key]: !s[r.key] }), r.title), off);
                for (const c of APP.counters) if (c.row === r.key) COUNTS.line(row, c.key);
                return row;
            }
            if (r.type === 'choice') {
                const seg = (wide) => h('div', { class: 'seg' + (wide ? ' wide' : ''), role: 'radiogroup', 'aria-label': r.title, style: wide ? '--cols:' + Math.min(r.options.length, r.options.some(o => o[1].length > 9) ? 3 : 4) : null },
                    r.options.map(([v, label]) => h('button', { class: v === s[r.key] ? 'on' : null, role: 'radio', 'aria-checked': String(v === s[r.key]), text: label,
                        onclick: () => { this.open_.delete(r.key); save({ [r.key]: v }); } })));
                // 2–3 short options sit inline; longer sets fold into a pill that opens the buttons underneath
                if (r.options.length <= 3 && r.options.every(o => o[1].length <= 8)) return this.row(r.title, r.desc, seg(false), off);
                const open = this.open_.has(r.key), cur = r.options.find(o => o[0] === s[r.key]);
                const pick = h('button', { class: 'pick', 'aria-expanded': String(open), onclick: () => { open ? this.open_.delete(r.key) : this.open_.add(r.key); this.render(); } },
                    cur ? cur[1] : '', icon(ICONS.chev, 12));
                return h('div', { class: 'fold' }, this.row(r.title, r.desc, pick, off), open ? seg(true) : null);
            }
            if (r.type === 'slider') {
                const fmt = v => String(v);
                const num = h('input', { class: 'num', type: 'number', min: r.min, max: r.max, step: r.step, value: s[r.key], 'aria-label': r.title,
                    onchange: e => { const v = +e.target.value; if (isFinite(v)) save({ [r.key]: Math.min(r.max, Math.max(r.min, v)) }); } });
                const range = h('input', { type: 'range', min: r.min, max: r.max, step: r.step, value: s[r.key], 'aria-label': r.title,
                    oninput: e => { num.value = fmt(e.target.value); }, onchange: e => save({ [r.key]: +e.target.value }) });
                return h('div', { class: 'fold' }, this.row(r.title, (r.desc || '') + (r.unit ? ` (${r.unit})` : ''), null, off), h('div', { class: 'slide' }, range, num));
            }
            return null;
        },
    };

    /* ───────────────────────── start ───────────────────────── */

    GM_registerMenuCommand('Open Aero Bubble', () => ui.toggle());
    GM_registerMenuCommand('Turn Aero Bubble on/off', () => save({ enabled: !loadSettings().enabled }));
    // settings changed in another tab
    GM_addValueChangeListener('settings', (k, o, n, remote) => { if (!remote) return; S.settings = loadSettings(); FEATURES.apply(S.settings); ui.render(); });
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => ui.render()); } catch {}
    log('v' + VERSION + ' on ' + HOST);
    // run as soon as there's an <html> to work on (a script started at document-start can come before it)
    const boot = () => { de = document.documentElement; FEATURES.start(); FEATURES.apply(S.settings); };
    if (document.documentElement) boot();
    else { const w = new MutationObserver(() => { if (document.documentElement) { w.disconnect(); boot(); } }); w.observe(document, { childList: true }); }
})();
