import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';


import en from '../../public/locales/en/common.json';
import ta from '../../public/locales/ta/common.json';
import bn from '../../public/locales/bn/common.json';
import hi from '../../public/locales/hi/common.json';
import te from '../../public/locales/te/common.json';
import ml from '../../public/locales/ml/common.json';

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ta: { translation: ta },
      bn: { translation: bn },
      hi: { translation: hi },
      te: { translation: te },
      ml: { translation: ml },
    },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });

export default i18n;
