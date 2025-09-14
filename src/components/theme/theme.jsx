export const categoryColors = {
  // Production Elements
  cast_members: { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-300', dark_bg: 'dark:bg-blue-900/50', dark_text: 'dark:text-blue-300', dark_border: 'dark:border-blue-700' },
  locations: { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-300', dark_bg: 'dark:bg-green-900/50', dark_text: 'dark:text-green-300', dark_border: 'dark:border-green-700' },
  props: { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-300', dark_bg: 'dark:bg-purple-900/50', dark_text: 'dark:text-purple-300', dark_border: 'dark:border-purple-700' },
  costumes: { bg: 'bg-pink-100', text: 'text-pink-800', border: 'border-pink-300', dark_bg: 'dark:bg-pink-900/50', dark_text: 'dark:text-pink-300', dark_border: 'dark:border-pink-700' },
  vehicles: { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-300', dark_bg: 'dark:bg-yellow-900/50', dark_text: 'dark:text-yellow-300', dark_border: 'dark:border-yellow-700' },
  special_effects: { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-300', dark_bg: 'dark:bg-red-900/50', dark_text: 'dark:text-red-300', dark_border: 'dark:border-red-700' },
  makeup: { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-300', dark_bg: 'dark:bg-orange-900/50', dark_text: 'dark:text-orange-300', dark_border: 'dark:border-orange-700' },
  sound: { bg: 'bg-indigo-100', text: 'text-indigo-800', border: 'border-indigo-300', dark_bg: 'dark:bg-indigo-900/50', dark_text: 'dark:text-indigo-300', dark_border: 'dark:border-indigo-700' },
  
  // Default/Misc
  default: { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-300', dark_bg: 'dark:bg-gray-700/50', dark_text: 'dark:text-gray-300', dark_border: 'dark:border-gray-600' }
};

export const getCategoryClassNames = (category) => {
  const styles = categoryColors[category] || categoryColors.default;
  return `${styles.bg} ${styles.text} ${styles.border} ${styles.dark_bg} ${styles.dark_text} ${styles.dark_border}`;
};