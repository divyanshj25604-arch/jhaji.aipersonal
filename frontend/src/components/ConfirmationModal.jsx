import { useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { AlertCircle, CheckCircle } from "lucide-react";
import { toast } from "sonner";

const ConfirmationModal = ({ api, plan, taskId, onClose }) => {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async (approved) => {
    setLoading(true);
    try {
      // Confirm all actions in the plan
      for (const step of plan) {
        if (step.confirm) {
          await axios.post(`${api}/actions/confirm`, {
            action_id: taskId,
            approved: approved
          });
        }
      }

      if (approved) {
        toast.success("Actions approved and executed");
      } else {
        toast.info("Actions cancelled");
      }
      
      onClose();
    } catch (error) {
      toast.error("Failed to confirm action");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="confirmation-modal">
        <DialogHeader>
          <DialogTitle className="modal-title">
            <AlertCircle className="title-icon" size={24} />
            Jhaji wants to perform actions
          </DialogTitle>
          <DialogDescription className="modal-description">
            Review the following actions before proceeding:
          </DialogDescription>
        </DialogHeader>

        <div className="plan-steps">
          {plan.map((step, idx) => (
            <div key={idx} className="plan-step" data-testid={`plan-step-${idx}`}>
              <div className="step-number">{idx + 1}</div>
              <div className="step-content">
                <p className="step-description">{step.desc}</p>
                <div className="step-meta">
                  <span className="step-tool">Tool: {step.tool}</span>
                  {step.confirm && (
                    <span className="step-confirm">Requires confirmation</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <DialogFooter className="modal-footer">
          <Button
            data-testid="cancel-action-btn"
            variant="outline"
            onClick={() => handleConfirm(false)}
            disabled={loading}
            className="cancel-btn"
          >
            Cancel
          </Button>
          <Button
            data-testid="confirm-action-btn"
            onClick={() => handleConfirm(true)}
            disabled={loading}
            className="confirm-btn"
          >
            <CheckCircle size={18} />
            Confirm & Execute
          </Button>
        </DialogFooter>

        <style jsx>{`
          .modal-title {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            font-family: 'Space Grotesk', sans-serif;
            color: #00695c;
          }

          .title-icon {
            color: #ff6f00;
          }

          .modal-description {
            color: #00897b;
            margin-top: 0.5rem;
          }

          .plan-steps {
            margin: 1.5rem 0;
            display: flex;
            flex-direction: column;
            gap: 1rem;
          }

          .plan-step {
            display: flex;
            gap: 1rem;
            padding: 1rem;
            background: rgba(0, 150, 136, 0.05);
            border-radius: 12px;
            border-left: 3px solid #00897b;
          }

          .step-number {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: linear-gradient(135deg, #00897b 0%, #00695c 100%);
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 600;
            flex-shrink: 0;
          }

          .step-content {
            flex: 1;
          }

          .step-description {
            font-size: 0.95rem;
            color: #00695c;
            margin-bottom: 0.5rem;
            font-weight: 500;
          }

          .step-meta {
            display: flex;
            gap: 1rem;
            font-size: 0.8rem;
          }

          .step-tool {
            color: #00897b;
            background: rgba(0, 150, 136, 0.1);
            padding: 0.25rem 0.625rem;
            border-radius: 6px;
          }

          .step-confirm {
            color: #ff6f00;
            background: rgba(255, 111, 0, 0.1);
            padding: 0.25rem 0.625rem;
            border-radius: 6px;
          }

          .modal-footer {
            display: flex;
            gap: 0.75rem;
            margin-top: 1.5rem;
          }

          .cancel-btn {
            border-radius: 10px;
            border: 1px solid rgba(0, 150, 136, 0.2);
            color: #00695c;
          }

          .confirm-btn {
            border-radius: 10px;
            background: linear-gradient(135deg, #00897b 0%, #00695c 100%);
            color: white;
            display: flex;
            align-items: center;
            gap: 0.5rem;
          }

          .confirm-btn:hover:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: 0 6px 16px rgba(0, 150, 136, 0.3);
          }
        `}</style>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmationModal;