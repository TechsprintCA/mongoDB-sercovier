/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ["class"],
    content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
        extend: {
                borderRadius: {
                        lg: '0.5rem',
                        md: '0.3rem',
                        sm: '0.125rem'
                },
                colors: {
                        maple: '#5A3A1A',
                        honey: '#C6924B',
                        beige: '#F3E8D3',
                        charcoal: '#1C1C1C',
                        cream: '#FAF8F3',
                        background: '#FAF8F3',
                        foreground: '#1C1C1C',
                        card: {
                                DEFAULT: '#F3E8D3',
                                foreground: '#1C1C1C'
                        },
                        popover: {
                                DEFAULT: '#F3E8D3',
                                foreground: '#1C1C1C'
                        },
                        primary: {
                                DEFAULT: '#5A3A1A',
                                foreground: '#FAF8F3'
                        },
                        secondary: {
                                DEFAULT: '#F3E8D3',
                                foreground: '#5A3A1A'
                        },
                        muted: {
                                DEFAULT: '#F3E8D3',
                                foreground: '#5A3A1A'
                        },
                        accent: {
                                DEFAULT: '#C6924B',
                                foreground: '#1C1C1C'
                        },
                        destructive: {
                                DEFAULT: '#DC2626',
                                foreground: '#FAF8F3'
                        },
                        border: '#5A3A1A',
                        input: '#5A3A1A',
                        ring: '#C6924B',
                        chart: {
                                '1': '#5A3A1A',
                                '2': '#C6924B',
                                '3': '#F3E8D3',
                                '4': '#1C1C1C',
                                '5': '#FAF8F3'
                        }
                },
                fontFamily: {
                        heading: ['Pompiere', 'cursive'],
                        body: ['Roboto', 'sans-serif']
                },
                boxShadow: {
                        'maple': '4px 4px 0px 0px rgba(90,58,26,1)',
                        'maple-lg': '8px 8px 0px 0px rgba(90,58,26,0.2)'
                },
                keyframes: {
                        'accordion-down': {
                                from: {
                                        height: '0'
                                },
                                to: {
                                        height: 'var(--radix-accordion-content-height)'
                                }
                        },
                        'accordion-up': {
                                from: {
                                        height: 'var(--radix-accordion-content-height)'
                                },
                                to: {
                                        height: '0'
                                }
                        },
                        'fade-in': {
                                from: { opacity: '0', transform: 'translateY(10px)' },
                                to: { opacity: '1', transform: 'translateY(0)' }
                        }
                },
                animation: {
                        'accordion-down': 'accordion-down 0.2s ease-out',
                        'accordion-up': 'accordion-up 0.2s ease-out',
                        'fade-in': 'fade-in 0.5s ease-out forwards'
                }
        }
  },
  plugins: [require("tailwindcss-animate")],
};
