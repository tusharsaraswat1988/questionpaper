import { useCallback, useRef, useState } from 'react';
import type { DragEvent, ChangeEvent } from 'react';
import { cn } from '../../utils/helpers';
import { Upload, X, FileImage, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from './Button';
import type { UploadedFile, QualityStatus } from '../../types';
import { formatFileSize, getQualityStatusColor, getQualityStatusLabel } from '../../utils/helpers';

interface FileUploadProps {
  files: UploadedFile[];
  onFilesChange: (files: UploadedFile[]) => void;
  onRemoveFile: (fileId: string) => void;
  onUpdateQuality: (fileId: string, status: QualityStatus) => void;
  maxFiles?: number;
  maxSizeMB?: number;
  acceptedTypes?: string[];
  disabled?: boolean;
  showQualitySelector?: boolean;
}

export function FileUpload({
  files,
  onFilesChange,
  onRemoveFile,
  onUpdateQuality,
  maxFiles = 10,
  maxSizeMB = 20,
  acceptedTypes = ['image/jpeg', 'image/png', 'application/pdf'],
  disabled = false,
  showQualitySelector = false,
}: FileUploadProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const acceptedTypesString = acceptedTypes.join(',');

  const validateFile = (file: File): string | null => {
    if (!acceptedTypes.includes(file.type)) {
      return `File type ${file.type} is not supported. Accepted types: ${acceptedTypesString}`;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      return `File size exceeds ${maxSizeMB}MB limit`;
    }
    return null;
  };

  const createFilePreview = (file: File): string => {
    if (file.type.startsWith('image/')) {
      return URL.createObjectURL(file);
    }
    return '';
  };

  const handleFiles = useCallback(
    (newFiles: FileList | File[]) => {
      const fileArray = Array.from(newFiles);
      const validFiles: UploadedFile[] = [];
      const errors: string[] = [];

      for (const file of fileArray) {
        const error = validateFile(file);
        if (error) {
          errors.push(`${file.name}: ${error}`);
          continue;
        }

        if (files.length + validFiles.length >= maxFiles) {
          errors.push(`Maximum ${maxFiles} files allowed`);
          break;
        }

        const preview = createFilePreview(file);
        validFiles.push({
          id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          file,
          name: file.name,
          size: file.size,
          type: file.type,
          preview,
          qualityStatus: 'pending',
        });
      }

      if (validFiles.length > 0) {
        onFilesChange([...files, ...validFiles]);
      }

      if (errors.length > 0) {
        alert(errors.join('\n'));
      }
    },
    [files, maxFiles, onFilesChange, validateFile]
  );

  const handleDrag = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragActive(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles]
  );

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFiles(e.target.files);
      }
      e.target.value = '';
    },
    [handleFiles]
  );

  const handleRemove = (fileId: string) => {
    const file = files.find((f) => f.id === fileId);
    if (file?.preview) {
      URL.revokeObjectURL(file.preview);
    }
    onRemoveFile(fileId);
  };

  const handleQualityChange = (fileId: string, status: QualityStatus) => {
    onUpdateQuality(fileId, status);
  };

  return (
    <div className="space-y-4">
      <div
        ref={fileInputRef}
        className={cn(
          'dropzone relative',
          isDragActive && 'dropzone-active',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={disabled ? undefined : handleClick}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault();
            handleClick();
          }
        }}
      >
        <input
          type="file"
          ref={fileInputRef}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={handleChange}
          multiple
          accept={acceptedTypesString}
          disabled={disabled}
          aria-label="Upload files"
        />
        <div className="flex flex-col items-center justify-center">
          <Upload className="w-12 h-12 text-gray-400 mb-3" />
          <p className="text-lg font-medium text-gray-900">
            Drag and drop files here, or click to browse
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Support for JPG, PNG, PDF (max {maxSizeMB}MB each, {maxFiles} files max)
          </p>
        </div>
      </div>

      {files.length > 0 && (
        <div className="space-y-2" role="list" aria-label="Uploaded files">
          {files.map((file) => (
            <div key={file.id} className="file-item" role="listitem">
              <div className="file-item-info">
                <div className="file-item-thumbnail">
                  {file.preview ? (
                    <img src={file.preview} alt={file.name} className="w-full h-full object-cover" />
                  ) : file.type === 'application/pdf' ? (
                    <FileText className="w-6 h-6 text-red-500" />
                  ) : (
                    <FileImage className="w-6 h-6 text-gray-400" />
                  )}
                </div>
                <div className="file-item-details">
                  <p className="file-item-name" title={file.name}>{file.name}</p>
                  <p className="file-item-size">{formatFileSize(file.size)}</p>
                </div>
              </div>
              <div className="file-item-actions flex items-center gap-2">
                {showQualitySelector && file.qualityStatus && (
                  <select
                    value={file.qualityStatus}
                    onChange={(e) => handleQualityChange(file.id, e.target.value as QualityStatus)}
                    className="input input-sm text-xs py-1 px-2"
                    aria-label={`Quality status for ${file.name}`}
                  >
                    <option value="pending">Pending</option>
                    <option value="clear">Clear</option>
                    <option value="blurry">Blurry</option>
                    <option value="low_resolution">Low Resolution</option>
                    <option value="cropped">Cropped</option>
                    <option value="shadow">Shadow</option>
                    <option value="rotated">Rotated</option>
                  </select>
                )}
                {file.qualityStatus && (
                  <span
                    className={cn(
                      'badge',
                      getQualityStatusColor(file.qualityStatus)
                    )}
                  >
                    {file.qualityStatus === 'clear' ? (
                      <>
                        <CheckCircle className="w-3 h-3 mr-1" />
                        {getQualityStatusLabel(file.qualityStatus)}
                      </>
                    ) : file.qualityStatus === 'pending' ? (
                      'Pending'
                    ) : (
                      <>
                        <AlertCircle className="w-3 h-3 mr-1" />
                        {getQualityStatusLabel(file.qualityStatus)}
                      </>
                    )}
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemove(file.id)}
                  disabled={disabled}
                  aria-label={`Remove ${file.name}`}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}