export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Catalog: undefined;
  Categories: undefined;
  CategoryContents: { categoryId: number; categoryName: string };
  Artists: undefined;
  ArtistDetails: { artistId: number };
  Details: { contentId: number };
  Player: {
    contentId: number;
    episodeId?: number;
    title: string;
    subtitle?: string;
  };
};
