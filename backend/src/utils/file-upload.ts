import multer from "multer";
import path from "path";
import fs from "fs";

// Create uploads directories if they don't exist
const contractsDir = path.join(__dirname, "../../uploads/contracts");
const filesDir = path.join(__dirname, "../../uploads/files");

[contractsDir, filesDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configure storage for contracts
const contractStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, contractsDir);
  },
  filename: function (req, file, cb) {
    // Create unique filename using project ID and timestamp
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(
      null,
      `contract-${req.params.id}-${uniqueSuffix}${path.extname(
        file.originalname
      )}`
    );
  },
});

// Configure storage for project files
const fileStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, filesDir);
  },
  filename: function (req, file, cb) {
    // Create unique filename using project ID and timestamp
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(
      null,
      `file-${req.params.id}-${uniqueSuffix}${path.extname(file.originalname)}`
    );
  },
});

// File filter to only allow PDFs for contracts
const contractFileFilter = (
  req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  if (file.mimetype === "application/pdf") {
    cb(null, true);
  } else {
    cb(new Error("Only PDF files are allowed"));
  }
};

// File filter for project files - allow common document types
const projectFileFilter = (
  req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const allowedMimeTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain",
    "image/jpeg",
    "image/png",
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("File type not allowed"));
  }
};

// Create multer instances
const uploadContract = multer({
  storage: contractStorage,
  fileFilter: contractFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

const uploadFile = multer({
  storage: fileStorage,
  fileFilter: projectFileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB limit
  },
});

export { uploadContract, uploadFile };
