/**
 * 图片压缩工具 - JavaScript功能实现
 * 实现图片上传、压缩、预览和下载功能
 */

class ImageCompressor {
    constructor() {
        // 初始化DOM元素引用
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.controlPanel = document.getElementById('controlPanel');
        this.previewSection = document.getElementById('previewSection');
        this.qualitySlider = document.getElementById('qualitySlider');
        this.qualityValue = document.getElementById('qualityValue');
        this.resetBtn = document.getElementById('resetBtn');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        
        // 图片预览元素
        this.originalImage = document.getElementById('originalImage');
        this.compressedImage = document.getElementById('compressedImage');
        
        // 信息显示元素
        this.originalSize = document.getElementById('originalSize');
        this.compressedSize = document.getElementById('compressedSize');
        this.originalDimensions = document.getElementById('originalDimensions');
        this.compressedDimensions = document.getElementById('compressedDimensions');
        this.compressionRatio = document.getElementById('compressionRatio');
        this.spaceSaved = document.getElementById('spaceSaved');
        
        // 存储当前处理的图片数据
        this.currentFile = null;
        this.originalImageData = null;
        this.compressedImageData = null;
        
        // 初始化事件监听器
        this.initEventListeners();
    }
    
    /**
     * 初始化所有事件监听器
     */
    initEventListeners() {
        // 上传区域点击事件
        this.uploadArea.addEventListener('click', () => {
            this.fileInput.click();
        });
        
        // 文件输入变化事件
        this.fileInput.addEventListener('change', (e) => {
            this.handleFileSelect(e.target.files[0]);
        });
        
        // 拖拽上传事件
        this.uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadArea.classList.add('dragover');
        });
        
        this.uploadArea.addEventListener('dragleave', () => {
            this.uploadArea.classList.remove('dragover');
        });
        
        this.uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadArea.classList.remove('dragover');
            const file = e.dataTransfer.files[0];
            this.handleFileSelect(file);
        });
        
        // 压缩质量滑块变化事件（使用防抖优化性能）
        this.qualitySlider.addEventListener('input', Utils.debounce((e) => {
            this.qualityValue.textContent = e.target.value + '%';
            if (this.currentFile) {
                this.compressImage();
            }
        }, 100));
        
        // 按钮点击事件
        this.resetBtn.addEventListener('click', () => {
            this.reset();
        });
        
        this.downloadBtn.addEventListener('click', () => {
            this.downloadCompressedImage();
        });
        
        // 键盘快捷键支持
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + S 下载图片
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                if (this.compressedImageData) {
                    this.downloadCompressedImage();
                }
            }
            
            // Ctrl/Cmd + R 重置
            if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
                e.preventDefault();
                this.reset();
            }
            
            // Escape 键重置
            if (e.key === 'Escape') {
                this.reset();
            }
        });
    }
    
    /**
     * 处理文件选择
     * @param {File} file - 选择的图片文件
     */
    handleFileSelect(file) {
        if (!file) return;
        
        // 验证文件类型
        if (!this.isValidImageFile(file)) {
            this.showError('请选择有效的图片文件（PNG、JPG、JPEG）');
            return;
        }
        
        // 验证文件大小（限制为10MB）
        if (file.size > 10 * 1024 * 1024) {
            this.showError('图片文件大小不能超过10MB');
            return;
        }
        
        this.currentFile = file;
        this.showLoading(true);
        
        // 读取并显示原图
        this.loadOriginalImage(file);
    }
    
    /**
     * 验证图片文件类型
     * @param {File} file - 文件对象
     * @returns {boolean} - 是否为有效图片文件
     */
    isValidImageFile(file) {
        const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
        return validTypes.includes(file.type);
    }
    
    /**
     * 加载并显示原始图片
     * @param {File} file - 图片文件
     */
    loadOriginalImage(file) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            const img = new Image();
            
            img.onload = () => {
                this.originalImageData = {
                    src: e.target.result,
                    width: img.width,
                    height: img.height,
                    size: file.size
                };
                
                // 显示原图信息
                this.displayOriginalImage();
                
                // 开始压缩
                this.compressImage();
            };
            
            img.onerror = () => {
                this.showError('图片加载失败，请选择其他图片');
                this.showLoading(false);
            };
            
            img.src = e.target.result;
        };
        
        reader.onerror = () => {
            this.showError('文件读取失败，请重试');
            this.showLoading(false);
        };
        
        reader.readAsDataURL(file);
    }
    
    /**
     * 显示原始图片信息
     */
    displayOriginalImage() {
        this.originalImage.src = this.originalImageData.src;
        this.originalSize.textContent = this.formatFileSize(this.originalImageData.size);
        this.originalDimensions.textContent = `${this.originalImageData.width} × ${this.originalImageData.height}`;
    }
    
    /**
     * 压缩图片
     */
    compressImage() {
        if (!this.originalImageData) return;
        
        const quality = parseInt(this.qualitySlider.value) / 100;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        
        img.onload = () => {
            // 设置画布尺寸
            canvas.width = img.width;
            canvas.height = img.height;
            
            // 设置高质量渲染
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            
            // 绘制图片到画布
            ctx.drawImage(img, 0, 0);
            
            // 根据原图格式选择输出格式
            const outputFormat = this.getOutputFormat(this.currentFile.type);
            
            // 转换为压缩后的数据URL
            const compressedDataURL = canvas.toDataURL(outputFormat, quality);
            
            // 计算压缩后的文件大小
            const compressedSize = this.getDataURLSize(compressedDataURL);
            
            // 存储压缩后的数据
            this.compressedImageData = {
                src: compressedDataURL,
                width: img.width,
                height: img.height,
                size: compressedSize
            };
            
            // 显示压缩后的图片
            this.displayCompressedImage();
            
            // 显示统计信息
            this.displayCompressionStats();
            
            // 隐藏加载状态
            this.showLoading(false);
            
            // 显示控制面板和预览区域
            this.controlPanel.style.display = 'block';
            this.previewSection.style.display = 'block';
        };
        
        img.src = this.originalImageData.src;
    }
    
    /**
     * 显示压缩后的图片信息
     */
    displayCompressedImage() {
        this.compressedImage.src = this.compressedImageData.src;
        this.compressedSize.textContent = this.formatFileSize(this.compressedImageData.size);
        this.compressedDimensions.textContent = `${this.compressedImageData.width} × ${this.compressedImageData.height}`;
    }
    
    /**
     * 显示压缩统计信息
     */
    displayCompressionStats() {
        const originalSize = this.originalImageData.size;
        const compressedSize = this.compressedImageData.size;
        
        // 计算压缩比例
        const ratio = ((originalSize - compressedSize) / originalSize * 100).toFixed(1);
        this.compressionRatio.textContent = `${ratio}%`;
        
        // 计算节省的空间
        const saved = originalSize - compressedSize;
        this.spaceSaved.textContent = this.formatFileSize(saved);
        
        // 根据压缩效果设置颜色
        const ratioElement = this.compressionRatio;
        const savedElement = this.spaceSaved;
        
        if (parseFloat(ratio) > 50) {
            ratioElement.style.color = 'var(--success-color)';
            savedElement.style.color = 'var(--success-color)';
        } else if (parseFloat(ratio) > 20) {
            ratioElement.style.color = 'var(--warning-color)';
            savedElement.style.color = 'var(--warning-color)';
        } else {
            ratioElement.style.color = 'var(--error-color)';
            savedElement.style.color = 'var(--error-color)';
        }
    }
    
    /**
     * 下载压缩后的图片
     */
    downloadCompressedImage() {
        if (!this.compressedImageData) {
            this.showError('没有可下载的图片');
            return;
        }
        
        // 创建下载链接
        const link = document.createElement('a');
        link.download = this.generateFileName();
        link.href = this.compressedImageData.src;
        
        // 触发下载
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
    /**
     * 获取输出格式
     * @param {string} inputType - 输入文件类型
     * @returns {string} - 输出格式
     */
    getOutputFormat(inputType) {
        // 根据输入格式选择最佳输出格式
        if (inputType === 'image/png') {
            return 'image/png'; // PNG保持PNG格式以保留透明度
        } else {
            return 'image/jpeg'; // JPG/JPEG输出为JPEG格式
        }
    }
    
    /**
     * 生成下载文件名
     * @returns {string} - 文件名
     */
    generateFileName() {
        const originalName = this.currentFile.name;
        const nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');
        const quality = this.qualitySlider.value;
        const outputFormat = this.getOutputFormat(this.currentFile.type);
        const extension = outputFormat === 'image/png' ? 'png' : 'jpg';
        return `${nameWithoutExt}_compressed_${quality}%.${extension}`;
    }
    
    /**
     * 重置所有状态
     */
    reset() {
        // 清空文件输入
        this.fileInput.value = '';
        
        // 重置数据
        this.currentFile = null;
        this.originalImageData = null;
        this.compressedImageData = null;
        
        // 隐藏面板
        this.controlPanel.style.display = 'none';
        this.previewSection.style.display = 'none';
        
        // 重置滑块
        this.qualitySlider.value = 80;
        this.qualityValue.textContent = '80%';
        
        // 清空图片显示
        this.originalImage.src = '';
        this.compressedImage.src = '';
        
        // 重置信息显示
        this.originalSize.textContent = '-';
        this.compressedSize.textContent = '-';
        this.originalDimensions.textContent = '-';
        this.compressedDimensions.textContent = '-';
        this.compressionRatio.textContent = '-';
        this.spaceSaved.textContent = '-';
    }
    
    /**
     * 显示/隐藏加载状态
     * @param {boolean} show - 是否显示加载状态
     */
    showLoading(show) {
        this.loadingOverlay.style.display = show ? 'flex' : 'none';
    }
    
    /**
     * 显示错误信息
     * @param {string} message - 错误信息
     */
    showError(message) {
        // 创建错误提示元素
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--error-color);
            color: white;
            padding: 1rem 1.5rem;
            border-radius: var(--border-radius);
            box-shadow: var(--shadow-medium);
            z-index: 1001;
            font-weight: 500;
            animation: slideIn 0.3s ease-out;
        `;
        
        // 添加动画样式
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
        `;
        document.head.appendChild(style);
        
        // 添加到页面
        document.body.appendChild(errorDiv);
        
        // 3秒后自动移除
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
            if (style.parentNode) {
                style.parentNode.removeChild(style);
            }
        }, 3000);
    }
    
    /**
     * 格式化文件大小
     * @param {number} bytes - 字节数
     * @returns {string} - 格式化后的文件大小
     */
    formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }
    
    /**
     * 计算DataURL的大小
     * @param {string} dataURL - DataURL字符串
     * @returns {number} - 字节数
     */
    getDataURLSize(dataURL) {
        // 移除data:image/jpeg;base64,前缀
        const base64 = dataURL.split(',')[1];
        // 计算Base64编码后的字节数
        return Math.round((base64.length * 3) / 4);
    }
}

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new ImageCompressor();
});

// 添加一些实用的工具函数
const Utils = {
    /**
     * 防抖函数
     * @param {Function} func - 要防抖的函数
     * @param {number} wait - 等待时间
     * @returns {Function} - 防抖后的函数
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    /**
     * 节流函数
     * @param {Function} func - 要节流的函数
     * @param {number} limit - 时间限制
     * @returns {Function} - 节流后的函数
     */
    throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
};
