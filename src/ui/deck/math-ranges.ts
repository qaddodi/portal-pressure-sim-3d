// The maths face's two files and what each holds (scripts/gen-math-font.py writes these; public/fonts/fonts.css says the same: tests/font-coverage.test.ts).
export const MATH_EQ_FILE = 'stix-two-math-eq.woff2';
/** What an equation on a slide or in the notes is set with. */
export const MATH_EQ_RANGE = 'U+20-7E, U+A0-FF, U+300-33F, U+346-347, U+34C-34D, U+359, U+35C, U+360-362, U+391-3A1, U+3A3-3C9, U+2009-200D, U+2010-2015, U+2018-2019, U+201C-201D, ' +
  'U+2022, U+2026, U+202F, U+2032-2033, U+2061-2064, U+2070-2071, U+2074-208E, U+210E, U+2190-2194, U+2202, U+2206, U+2211-2212, U+2215, U+2219-221A, ' +
  'U+221D-221E, U+222B, U+2248, U+2260-2261, U+2264-2265, U+22C5, U+29F5, U+1D434-1D454, U+1D456-1D467, U+1D6E2-1D71B';
/** Every other character (a tester's own equation): the whole file, asked for only then. */
export const MATH_REST_RANGE = 'U+0-1F, U+7F-9F, U+100-2FF, U+340-345, U+348-34B, U+34E-358, U+35A-35B, U+35D-35F, U+363-390, U+3A2, U+3CA-2008, U+200E-200F, U+2016-2017, U+201A-201B, ' +
  'U+201E-2021, U+2023-2025, U+2027-202E, U+2030-2031, U+2034-2060, U+2065-206F, U+2072-2073, U+208F-210D, U+210F-218F, U+2195-2201, U+2203-2205, ' +
  'U+2207-2210, U+2213-2214, U+2216-2218, U+221B-221C, U+221F-222A, U+222C-2247, U+2249-225F, U+2262-2263, U+2266-22C4, U+22C6-29F4, U+29F6-1D433, ' +
  'U+1D455, U+1D468-1D6E1, U+1D71C-10FFFF';
