/* library/theme/m3-sys-tokens.js — GENERATED. Do not hand-edit.
   Source: design-system/tokens/tokens.css (shape · state · spacing · layout · elevation · motion · typescale).
   Parsed from the CSS custom properties, so the theme cannot drift from the token file.
   Exposes window.M3Sys. */
var rootObj = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this);
var M3Sys = rootObj.M3Sys = {
  "shape": {
    "none": 0,
    "extraSmall": 4,
    "small": 8,
    "medium": 12,
    "large": 16,
    "largeIncreased": 20,
    "extraLarge": 28,
    "extraLargeIncreased": 32,
    "extraExtraLarge": 48,
    "full": 1000
  },
  "state": {
    "hover": 0.08,
    "focus": 0.1,
    "pressed": 0.1,
    "dragged": 0.16,
    "disabledContent": 0.38,
    "disabledContainer": 0.12
  },
  "spacing": {
    "1": 4,
    "2": 8,
    "3": 12,
    "4": 16,
    "5": 20,
    "6": 24,
    "7": 28,
    "8": 32,
    "10": 40,
    "12": 48,
    "14": 56,
    "16": 64,
    "20": 80,
    "24": 96
  },
  "layout": {
    "marginCompact": 16,
    "marginMediumUp": 24,
    "gutterCompact": 16,
    "gutterMediumUp": 24
  },
  "elevation": [
    "none",
    "0px 1px 2px 0px rgba(0,0,0,0.3), 0px 1px 3px 1px rgba(0,0,0,0.15)",
    "0px 1px 2px 0px rgba(0,0,0,0.3), 0px 2px 6px 2px rgba(0,0,0,0.15)",
    "0px 1px 3px 0px rgba(0,0,0,0.3), 0px 4px 8px 3px rgba(0,0,0,0.15)",
    "0px 2px 3px 0px rgba(0,0,0,0.3), 0px 6px 10px 4px rgba(0,0,0,0.15)",
    "0px 4px 4px 0px rgba(0,0,0,0.3), 0px 8px 12px 6px rgba(0,0,0,0.15)"
  ],
  "motion": {
    "spring": {
      "expressive": {
        "spatialFast": { "damping": 0.6, "stiffness": 800 },
        "spatialDefault": { "damping": 0.8, "stiffness": 380 },
        "spatialSlow": { "damping": 0.8, "stiffness": 200 },
        "effectsFast": { "damping": 1, "stiffness": 3800 },
        "effectsDefault": { "damping": 1, "stiffness": 1600 },
        "effectsSlow": { "damping": 1, "stiffness": 800 }
      },
      "standard": {
        "spatialFast": { "damping": 0.9, "stiffness": 1400 },
        "spatialDefault": { "damping": 0.9, "stiffness": 700 },
        "spatialSlow": { "damping": 0.9, "stiffness": 300 },
        "effectsFast": { "damping": 1, "stiffness": 3800 },
        "effectsDefault": { "damping": 1, "stiffness": 1600 },
        "effectsSlow": { "damping": 1, "stiffness": 800 }
      }
    },
    "easing": {
      "emphasized": "cubic-bezier(0.2, 0, 0, 1)",
      "emphasizedDecelerate": "cubic-bezier(0.05, 0.7, 0.1, 1)",
      "emphasizedAccelerate": "cubic-bezier(0.3, 0, 0.8, 0.15)",
      "standard": "cubic-bezier(0.2, 0, 0, 1)",
      "standardDecelerate": "cubic-bezier(0, 0, 0, 1)",
      "standardAccelerate": "cubic-bezier(0.3, 0, 1, 1)",
      "legacy": "cubic-bezier(0.4, 0, 0.2, 1)",
      "linear": "cubic-bezier(0, 0, 1, 1)"
    },
    "duration": {
      "short1": 50,
      "short2": 100,
      "short3": 150,
      "short4": 200,
      "medium1": 250,
      "medium2": 300,
      "medium3": 350,
      "medium4": 400,
      "long1": 450,
      "long2": 500,
      "long3": 550,
      "long4": 600,
      "extraLong1": 700,
      "extraLong2": 800,
      "extraLong3": 900,
      "extraLong4": 1000,
      "reduced": 1
    }
  },
  "typeface": {
    "plain": "\"Google Sans Text\", Roboto, \"Noto Sans Devanagari\", \"Noto Sans Gujarati\", system-ui, -apple-system, \"Segoe UI\", \"Helvetica Neue\", Arial, sans-serif",
    "brand": "\"Google Sans Text\", Roboto, \"Noto Sans Devanagari\", \"Noto Sans Gujarati\", system-ui, -apple-system, \"Segoe UI\", \"Helvetica Neue\", Arial, sans-serif",
    "display": "\"Roboto Flex\", Roboto, system-ui, sans-serif",
    "mono": "\"Roboto Mono\", ui-monospace, SFMono-Regular, Menlo, monospace"
  },
  "weight": {
    "regular": 400,
    "medium": 500,
    "bold": 600
  },
  "typescale": {
    "displayLarge": {
      "fontSize": "57px",
      "lineHeight": "64px",
      "letterSpacing": "-0.25px",
      "fontWeight": 400
    },
    "displayMedium": {
      "fontSize": "45px",
      "lineHeight": "52px",
      "letterSpacing": "0px",
      "fontWeight": 400
    },
    "displaySmall": {
      "fontSize": "36px",
      "lineHeight": "44px",
      "letterSpacing": "0px",
      "fontWeight": 400
    },
    "headlineLarge": {
      "fontSize": "32px",
      "lineHeight": "40px",
      "letterSpacing": "0px",
      "fontWeight": 400
    },
    "headlineMedium": {
      "fontSize": "28px",
      "lineHeight": "36px",
      "letterSpacing": "0px",
      "fontWeight": 400
    },
    "headlineSmall": {
      "fontSize": "24px",
      "lineHeight": "32px",
      "letterSpacing": "0px",
      "fontWeight": 400
    },
    "titleLarge": {
      "fontSize": "22px",
      "lineHeight": "28px",
      "letterSpacing": "0px",
      "fontWeight": 500
    },
    "titleMedium": {
      "fontSize": "16px",
      "lineHeight": "24px",
      "letterSpacing": "0.15px",
      "fontWeight": 500
    },
    "titleSmall": {
      "fontSize": "14px",
      "lineHeight": "20px",
      "letterSpacing": "0.1px",
      "fontWeight": 500
    },
    "bodyLarge": {
      "fontSize": "16px",
      "lineHeight": "24px",
      "letterSpacing": "0.5px",
      "fontWeight": 400
    },
    "bodyMedium": {
      "fontSize": "14px",
      "lineHeight": "20px",
      "letterSpacing": "0.25px",
      "fontWeight": 400
    },
    "bodySmall": {
      "fontSize": "12px",
      "lineHeight": "16px",
      "letterSpacing": "0.4px",
      "fontWeight": 400
    },
    "labelLarge": {
      "fontSize": "14px",
      "lineHeight": "20px",
      "letterSpacing": "0.1px",
      "fontWeight": 500
    },
    "labelMedium": {
      "fontSize": "12px",
      "lineHeight": "16px",
      "letterSpacing": "0.5px",
      "fontWeight": 500
    },
    "labelSmall": {
      "fontSize": "11px",
      "lineHeight": "16px",
      "letterSpacing": "0.5px",
      "fontWeight": 500
    }
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = M3Sys;
}

