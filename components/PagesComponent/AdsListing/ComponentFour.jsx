import { IoInformationCircleOutline } from "react-icons/io5";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useDropzone } from "react-dropzone";
import { HiOutlineUpload } from "react-icons/hi";
import { MdClose } from "react-icons/md";
import { toast } from "sonner";
import { t } from "@/utils";
import CustomImage from "@/components/Common/CustomImage"; // Assuming CustomImage can handle Blob URLs
import React, { useCallback, useState, useRef } from "react";
import imageCompression from 'browser-image-compression';

// Helper function to get current timestamp for logs
const getTimestamp = () => new Date().toISOString();

// NOTE: The `addWatermark` function from the original code has been omitted here
// as it was commented out in the source. If watermarking is desired, uncomment
// it from the original code and include it here, ensuring its performance is adequate.

const ComponentFour = ({
  uploadedImages, // Main image (expects an array, typically with one item)
  setUploadedImages,
  otherImages, // Gallery images
  setOtherImages,
  setStep,
  handleGoBack,
}) => {
  // const WATERMARK_TEXT = useRef("Dubaiza.com"); // Uncomment if re-enabling watermark

  const [isProcessingMain, setIsProcessingMain] = useState(false);
  const [isProcessingOthers, setIsProcessingOthers] = useState(false);

  const processImageFile = useCallback(async (file, isMainImage = false) => {
    if (!file) {
      console.warn(`[${getTimestamp()}] [WARN] [ProcessImage] No file provided for processing.`);
      return null;
    }
    console.debug(`[${getTimestamp()}] [DEBUG] [ProcessImage] Starting processing for ${file.name} (Main Image: ${isMainImage})`);
    console.debug(`[${getTimestamp()}] [DEBUG] [ProcessImage] Original size: ${file.size / 1024} KB, Type: ${file.type}`);

    try {
      const compressionOptions = {
        maxSizeMB: isMainImage ? 0.4 : 0.2, // Main image up to 400KB, others up to 200KB
        maxWidthOrHeight: isMainImage ? 1600 : 1200, // Main image max 1600px, others max 1200px
        useWebWorker: true, // Crucial for non-blocking compression
        fileType: 'image/webp', // Target WebP for better compression
        initialQuality: 0.88, // Good balance of quality and size
        alwaysKeepResolution: true // Maintain aspect ratio
      };
      console.debug(`[${getTimestamp()}] [DEBUG] [ProcessImage] Compression options:`, compressionOptions);

      const compressedFile = await imageCompression(file, compressionOptions);
      console.debug(`[${getTimestamp()}] [DEBUG] [ProcessImage] Compressed to WebP. Size: ${compressedFile.size / 1024} KB, Type: ${compressedFile.type}`);

      // If you decide to re-enable watermarking, uncomment the lines below:
      // const watermarkedBlob = await addWatermark(compressedFile, WATERMARK_TEXT.current, 'image/webp');
      // const processedFile = new File([watermarkedBlob], `${file.name.split('.').slice(0, -1).join('.')}.webp`, { type: 'image/webp' });

      const originalFileNameWithoutExt = file.name.split('.').slice(0, -1).join('.');
      const processedFile = new File([compressedFile], `${originalFileNameWithoutExt}.webp`, { type: 'image/webp' });
      console.debug(`[${getTimestamp()}] [DEBUG] [ProcessImage] Final processed file ready. Size: ${processedFile.size / 1024} KB, Type: ${processedFile.type}, Name: ${processedFile.name}`);

      return processedFile;

    } catch (error) {
      console.error(`[${getTimestamp()}] [ERROR] [ProcessImage] Error during image processing:`, error);
      toast.error(t("imageProcessingFailed"));
      return null;
    }
  }, [t]); // WATERMARK_TEXT.current would be stable, no need if commented out


  // --- Dropzone for Main Image ---
  const onDropMainImage = useCallback(async (acceptedFiles) => {
    console.info(`[${getTimestamp()}] [INFO] [MainDrop] Files dropped for main image:`, acceptedFiles.map(f => f.name));
    if (acceptedFiles.length === 0) {
      console.warn(`[${getTimestamp()}] [WARN] [MainDrop] No valid files accepted for main image.`);
      toast.error(t("wrongFile"));
      return;
    }

    setIsProcessingMain(true); // Set loading state
    const file = acceptedFiles[0];
    const processedFile = await processImageFile(file, true);
    if (processedFile) {
      setUploadedImages([processedFile]);
      console.info(`[${getTimestamp()}] [INFO] [MainDrop] Main image state updated with processed file.`);
    } else {
      console.warn(`[${getTimestamp()}] [WARN] [MainDrop] Main image processing failed, state not updated.`);
    }
    setIsProcessingMain(false); // Reset loading state
  }, [setUploadedImages, processImageFile, t]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: onDropMainImage,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".webp"], // Accept common image types, will convert to webp
    },
    multiple: false, // Only one main image
  });

  const removeMainImage = useCallback((index) => {
    console.info(`[${getTimestamp()}] [INFO] [Remove] Removing main image at index ${index}`);
    setUploadedImages((prevImages) => prevImages.filter((_, i) => i !== index));
    toast.success(t("mainImageRemoved"));
    console.info(`[${getTimestamp()}] [INFO] [Remove] Main image state updated.`);
  }, [setUploadedImages, t]);


  // --- Dropzone for Other Images ---
  const onDropOtherImages = useCallback(async (acceptedFiles) => {
    console.info(`[${getTimestamp()}] [INFO] [OtherDrop] Files dropped for gallery images:`, acceptedFiles.map(f => f.name));
    const currentFilesCount = otherImages.length;
    const remainingSlots = 5 - currentFilesCount; // Max 5 other images
    console.debug(`[${getTimestamp()}] [DEBUG] [OtherDrop] Current files: ${currentFilesCount}, Remaining slots: ${remainingSlots}`);

    if (remainingSlots === 0) {
      console.warn(`[${getTimestamp()}] [WARN] [OtherDrop] Image limit reached for gallery images.`);
      toast.error(t("imageLimitExceeded"));
      return;
    }

    if (acceptedFiles.length === 0) {
        console.warn(`[${getTimestamp()}] [WARN] [OtherDrop] No valid files accepted for gallery.`);
        toast.error(t("wrongFile"));
        return;
    }

    setIsProcessingOthers(true); // Set loading state
    const filesToProcess = acceptedFiles.slice(0, remainingSlots);
    console.info(`[${getTimestamp()}] [INFO] [OtherDrop] ${filesToProcess.length} files will be processed for gallery.`);
    const processedFiles = [];

    // Process sequentially to prevent browser overload with many images
    for (const file of filesToProcess) {
      const processedFile = await processImageFile(file, false);
      if (processedFile) {
        processedFiles.push(processedFile);
      } else {
        console.warn(`[${getTimestamp()}] [WARN] [OtherDrop] Processing failed for file: ${file.name}`);
      }
    }

    if (processedFiles.length > 0) {
        setOtherImages((prevImages) => [...prevImages, ...processedFiles]);
        toast.success(t("imagesUploadedSuccessfully", { count: processedFiles.length }));
        console.info(`[${getTimestamp()}] [INFO] [OtherDrop] Gallery image state updated with ${processedFiles.length} new processed files.`);
    } else {
        console.warn(`[${getTimestamp()}] [WARN] [OtherDrop] No new processed files to add to gallery.`);
    }

    if (acceptedFiles.length > remainingSlots) {
        console.warn(`[${getTimestamp()}] [WARN] [OtherDrop] ${acceptedFiles.length - remainingSlots} files were skipped due to limit.`);
        toast.error(
            t("youCanUpload") + " " + remainingSlots + " " + t("moreImages") + ". " +
            t("someFilesSkipped")
        );
    }
    setIsProcessingOthers(false); // Reset loading state
  }, [otherImages, setOtherImages, processImageFile, t]);

  const {
    getRootProps: getRootOtherProps,
    getInputProps: getInputOtherProps,
    isDragActive: isDragOtherActive,
  } = useDropzone({
    onDrop: onDropOtherImages,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".webp"], // Accept common image types, will convert to webp
    },
    multiple: true, // Multiple gallery images
  });

  const removeOtherImage = useCallback((index) => {
    console.info(`[${getTimestamp()}] [INFO] [Remove] Removing gallery image at index ${index}`);
    setOtherImages((prevImages) => prevImages.filter((_, i) => i !== index));
    toast.success(t("imageRemoved"));
    console.info(`[${getTimestamp()}] [INFO] [Remove] Gallery image state updated.`);
  }, [setOtherImages, t]);


  // Reusable render function for displaying files
  const filesRender = (filesArray, removeHandler) =>
    filesArray?.map((file, index) => (
      file && ( // Ensure file is not null/undefined
        <div key={index} className="relative group overflow-hidden rounded-2xl">
          <CustomImage // Use CustomImage component
            width={591}
            height={350}
            className="rounded-2xl object-cover aspect-[591/350] w-full h-full"
            src={URL.createObjectURL(file)}
            alt={file.name || `Uploaded Image ${index}`}
            loading="lazy"
            // CustomImage might handle onError internally, or you can add a prop
            // onError={placeholderImage} // If CustomImage doesn't handle it
          />
          <div className="absolute top-0 left-0 right-0 bottom-0 bg-black bg-opacity-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <button
              className="bg-white p-2 rounded-full shadow-lg hover:scale-110 transition-transform"
              onClick={() => removeHandler(index)}
              aria-label={`Remove image ${file.name || index}`}
            >
              <MdClose size={20} color="black" />
            </button>
            <div className="absolute bottom-2 left-2 text-white text-xs flex flex-col items-start p-1 bg-black bg-opacity-50 rounded">
                <span>{file.name}</span>
                <span>{Math.round(file.size / 1024)} KB</span>
            </div>
          </div>
        </div>
      )
    ));

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-col-1 md:grid-cols-2 gap-4">
        {/* Main Picture Section */}
        <div className="flex flex-col gap-3">
          <span className="requiredInputLabel text-sm font-semibold">
            {t("mainPicture")}
          </span>
          <div className="border-2 border-dashed rounded-lg p-2 min-h-[175px] flex items-center justify-center relative">
            {isProcessingMain && (
              <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75 z-10 rounded-lg">
                <p className="text-primary font-medium">{t("processingImage")}</p>
              </div>
            )}
            <div
              {...getRootProps()}
              className="flex flex-col w-full h-full items-center justify-center cursor-pointer"
              // Only show dropzone if no image is uploaded AND not currently processing
              style={{ display: uploadedImages.length > 0 && !isProcessingMain ? "none" : "" }}
            >
              <input {...getInputProps()} />
              {isDragActive ? (
                <span className="text-primary font-medium">
                  {t("dropFiles")}
                </span>
              ) : (
                <div className="flex flex-col gap-2 items-center text-center">
                  <span className="text-muted-foreground">
                    {t("dragFiles")}
                  </span>
                  <span className="text-muted-foreground">{t("or")}</span>
                  <div className="flex items-center text-primary">
                    <HiOutlineUpload size={24} />
                    <span className="font-medium">{t("upload")}</span>
                  </div>
                </div>
              )}
            </div>
            {/* Show main image if uploaded and not processing */}
            {!isProcessingMain && (
              <div className="flex flex-col gap-3 w-full h-full">
                  {filesRender(uploadedImages, removeMainImage)}
              </div>
            )}
          </div>
        </div>

        {/* Other Pictures Section */}
        <div className="flex flex-col gap-3">
          <span className="flex items-center gap-1 font-semibold text-sm">
            {t("otherPicture")}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex">
                    <IoInformationCircleOutline size={22} />
                  </span>
                </TooltipTrigger>
                <TooltipContent
                  side="top"
                  align="center"
                  className="font-normal"
                >
                  <p>{t("maxOtherImages")}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </span>
          <div className="border-2 border-dashed rounded-lg p-2 min-h-[175px] flex flex-col items-center justify-center relative">
            {isProcessingOthers && (
              <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75 z-10 rounded-lg">
                <p className="text-primary font-medium">{t("processingImages")}</p>
              </div>
            )}
            <div
              {...getRootOtherProps()}
              className="flex flex-col w-full h-full items-center justify-center cursor-pointer"
              // Only show dropzone if fewer than 5 images and not currently processing
              style={{ display: otherImages.length >= 5 && !isProcessingOthers ? "none" : "" }}
            >
              <input {...getInputOtherProps()} />
              {isDragOtherActive ? (
                <span className="text-primary font-medium">
                  {t("dropFiles")}
                </span>
              ) : (
                <div className="flex flex-col gap-2 items-center text-center">
                  <span className="text-muted-foreground">
                    {t("dragFiles")}
                  </span>
                  <span className="text-muted-foreground">{t("or")}</span>
                  <div className="flex items-center text-primary">
                    <HiOutlineUpload size={24} />
                    <span className="font-medium">{t("upload")}</span>
                  </div>
                </div>
              )}
            </div>
            {/* Show other images if uploaded and not processing */}
            {!isProcessingOthers && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 mt-3 w-full">
                  {filesRender(otherImages, removeOtherImage)}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-3">
        <button
          className="bg-black text-white px-4 py-2 rounded-md text-xl font-light"
          onClick={handleGoBack}
          disabled={isProcessingMain || isProcessingOthers} // Disable during processing
        >
          {t("back")}
        </button>
        <button
          className="bg-primary text-white  px-4 py-2 rounded-md text-xl font-light"
          onClick={() => setStep(5)}
          disabled={isProcessingMain || isProcessingOthers} // Disable during processing
        >
          {t("next")}
        </button>
      </div>
    </div>
  );
};

export default ComponentFour;