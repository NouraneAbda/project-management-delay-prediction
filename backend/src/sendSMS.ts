import axios from 'axios';

export const sendSMS = async (phoneNumber: string, message: string) => {
  try {
    const response = await axios.post('https://textbelt.com/text', {
      phone: phoneNumber,
      message: message,
      key: process.env.SMS_API_KEY,
    });

    if (response.data.success) {
      return { success: true, message: 'SMS sent successfully.' };
    } else {
      return { success: false, message: 'Failed to send SMS: ' + response.data.error };
    }
  } catch (error) {
    console.error('Error sending SMS:', error);
    return { success: false, message: 'Error sending SMS.' };
  }
};
