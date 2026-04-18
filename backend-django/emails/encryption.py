from cryptography.fernet import Fernet
from django.conf import settings
import base64

# ==================== Encryption Helper ====================
class PasswordEncryption:
    """Handles encryption/decryption of SMTP passwords"""
    
    @staticmethod
    def get_cipher():
        # In production, store this key securely (environment variable)
        key = getattr(settings, 'ENCRYPTION_KEY', Fernet.generate_key())
        return Fernet(key)
    
    @staticmethod
    def encrypt_password(password):
        """Encrypt password"""
        if not password:
            return ''
        cipher = PasswordEncryption.get_cipher()
        return cipher.encrypt(password.encode()).decode()
    
    @staticmethod
    def decrypt_password(encrypted_password):
        """Decrypt password"""
        if not encrypted_password:
            return ''
        try:
            cipher = PasswordEncryption.get_cipher()
            return cipher.decrypt(encrypted_password.encode()).decode()
        except Exception as e:
            print(f"Decryption error: {e}")
            return ''
