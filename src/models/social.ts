export interface SocialFeature {
  label: string;
  value: {
    name: string;
    lowColor: string;
    midColor?: string;
    highColor: string;
  };
}
