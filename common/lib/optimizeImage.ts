import FileResizer from "react-image-file-resizer";

/** Downscales an image to fit the board (max 900px) and returns a data URL. */
export const optimizeImage = (file: File, callback: (uri: string) => void) => {
  FileResizer.imageFileResizer(
    file,
    900,
    900,
    "WEBP",
    85,
    0,
    (uri) => callback(uri.toString()),
    "base64",
  );
};
